import { isIP } from "node:net";
import { lookup as nodeLookup } from "node:dns/promises";

import { websiteIconErrorCodes, websiteIconErrorMessages } from "./errors";
import {
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import {
  buildStoredWebsiteIconUrl,
  getWebsiteIconObjectKey,
  parseWebsiteUrl,
} from "utils/websiteIcons";
import {
  createWebsiteIconStorage,
  type StoredIconBytes,
  type WebsiteIconStorage,
} from "./websiteIconStorage";

const faviconProviderHostname = "www.google.com";
const faviconRedirectHostnames = new Set([
  "t0.gstatic.com",
  "t1.gstatic.com",
  "t2.gstatic.com",
  "t3.gstatic.com",
]);
const iconFetchTimeoutMs = 5_000;
const maxIconBytes = 256 * 1024;
const maxRedirects = 3;
/** 与 website-icons bucket 的 allowed_mime_types 一致；不接受 svg。 */
const storableIconContentTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);

type LookupAddress = { address: string; family: number };

export type WebsiteIcon = {
  /** 本项目 Storage 中的头像公开地址。 */
  url: string;
  /** 实际取到图标的官网写法（已补 https://，能用时补 www.），保存时用它。 */
  websiteUrl: string;
};

/** 只取官网 origin 向 Google favicon 服务请求头像（仅服务端抓取时使用）。 */
function buildGoogleFaviconUrl(websiteUrl: string) {
  const faviconUrl = new URL(`https://${faviconProviderHostname}/s2/favicons`);
  faviconUrl.searchParams.set("domain_url", new URL(websiteUrl).origin);
  faviconUrl.searchParams.set("sz", "128");
  return faviconUrl;
}

/** 表单带回的预览地址只有等于该官网在本项目 Storage 中的头像地址时才复用。 */
export function getReusableWebsiteIconUrl(
  websiteUrl: string,
  candidateUrl: string | null | undefined,
): string | null {
  if (!candidateUrl) return null;
  const storedUrl = buildStoredWebsiteIconUrl(websiteUrl);
  return storedUrl && candidateUrl === storedUrl ? storedUrl : null;
}

type WebsiteIconServiceDependencies = {
  fetchImpl?: typeof fetch;
  lookup?: (hostname: string) => Promise<LookupAddress[]>;
  timeoutMs?: number;
  storage?: WebsiteIconStorage;
};

function isPublicIpv4(address: string): boolean {
  const octets = address.split(".").map(Number);
  if (octets.length !== 4 || octets.some((octet) => !Number.isInteger(octet))) {
    return false;
  }

  const [a, b, c] = octets as [number, number, number, number];
  if (octets.some((octet) => octet < 0 || octet > 255)) return false;

  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
}

function embeddedIpv4FromIpv6(address: string): string | null {
  const normalized = new URL(`http://[${address}]/`).hostname.slice(1, -1);
  const groups = normalized.match(
    /^::(?:ffff:)?([\da-f]{1,4}):([\da-f]{1,4})$/,
  );
  if (!groups) return null;

  const high = Number.parseInt(groups[1]!, 16);
  const low = Number.parseInt(groups[2]!, 16);
  return `${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`;
}

function isPublicIp(address: string): boolean {
  const normalized = address.toLowerCase();
  const family = isIP(normalized);
  if (family === 4) return isPublicIpv4(normalized);
  if (family !== 6) return false;

  const embeddedIpv4 = embeddedIpv4FromIpv6(normalized);
  if (embeddedIpv4) return isPublicIpv4(embeddedIpv4);

  return !(
    normalized === "::" ||
    normalized === "::1" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    /^fe[89ab]/.test(normalized) ||
    normalized.startsWith("ff") ||
    normalized.startsWith("2001:db8:")
  );
}

function isBlockedHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, "");
  return (
    normalized === "localhost" ||
    normalized === "metadata.google.internal" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".local") ||
    normalized.endsWith(".internal") ||
    normalized.endsWith(".lan")
  );
}

const wwwPrefix = /^www\./i;

/**
 * https://example.com/a ⇄ https://www.example.com/a（其余部分保持用户写法）。
 * IP 地址或去掉 www 后不像域名时返回 null。参数须是 parseWebsiteUrl 的结果。
 */
function toggleWwwWebsiteUrl(websiteUrl: string): string | null {
  const { hostname } = new URL(websiteUrl);
  if (isIP(hostname.replace(/^\[|\]$/g, ""))) return null;

  const match = /^(https?:\/\/)([^/?#:]+)(.*)$/.exec(websiteUrl);
  if (!match) return null;
  const [, scheme, host, rest] = match as unknown as [
    string,
    string,
    string,
    string,
  ];
  const alternateHost = wwwPrefix.test(host)
    ? host.slice("www.".length)
    : `www.${host}`;
  if (!alternateHost.includes(".")) return null;
  return `${scheme}${alternateHost}${rest}`;
}

export function createWebsiteIconService({
  fetchImpl = fetch,
  lookup = async (hostname) =>
    nodeLookup(hostname, { all: true, verbatim: true }),
  timeoutMs = iconFetchTimeoutMs,
  storage = createWebsiteIconStorage(),
}: WebsiteIconServiceDependencies = {}) {
  async function requirePublicHostname(hostname: string): Promise<void> {
    const normalizedHostname = hostname.replace(/^\[|\]$/g, "");
    if (isBlockedHostname(normalizedHostname)) {
      throw new ValidationError(
        websiteIconErrorCodes.websiteInvalid,
        websiteIconErrorMessages.internalNetwork,
      );
    }

    const literalFamily = isIP(normalizedHostname);
    const addresses = literalFamily
      ? [{ address: normalizedHostname, family: literalFamily }]
      : await lookup(normalizedHostname);
    if (
      addresses.length === 0 ||
      addresses.some(({ address }) => !isPublicIp(address))
    ) {
      throw new ValidationError(
        websiteIconErrorCodes.websiteInvalid,
        websiteIconErrorMessages.notPublic,
      );
    }
  }

  function requireStorableWebsite(websiteUrl: string) {
    const parsedWebsiteUrl = parseWebsiteUrl(websiteUrl);
    if (!parsedWebsiteUrl) {
      throw new ValidationError(
        websiteIconErrorCodes.websiteInvalid,
        websiteIconErrorMessages.websiteInvalid,
      );
    }
    const website = new URL(parsedWebsiteUrl);
    if (website.username || website.password) {
      throw new ValidationError(
        websiteIconErrorCodes.websiteInvalid,
        websiteIconErrorMessages.credentialsNotAllowed,
      );
    }
    const objectKey = getWebsiteIconObjectKey(parsedWebsiteUrl);
    const storedUrl = buildStoredWebsiteIconUrl(parsedWebsiteUrl);
    if (!objectKey || !storedUrl) {
      throw new RepositoryError(
        websiteIconErrorCodes.storageFailed,
        websiteIconErrorMessages.fetchFailed,
      );
    }
    return { objectKey, storedUrl, website, websiteUrl: parsedWebsiteUrl };
  }

  /**
   * 向 Google 请求一个官网的图标。Google 明确答复「没有图标」（404、类型不对、空内容等）时
   * 返回 null，交给调用方换网址再试；网络失败、超时、跳转异常照常抛错。
   */
  async function downloadIconFrom(
    website: URL,
    signal: AbortSignal,
  ): Promise<StoredIconBytes | null> {
    await requirePublicHostname(website.hostname);

    let requestUrl = buildGoogleFaviconUrl(website.toString());

    for (
      let redirectCount = 0;
      redirectCount <= maxRedirects;
      redirectCount += 1
    ) {
      const isAllowedProviderHostname =
        requestUrl.hostname === faviconProviderHostname ||
        faviconRedirectHostnames.has(requestUrl.hostname);
      if (requestUrl.protocol !== "https:" || !isAllowedProviderHostname) {
        throw new RepositoryError(
          websiteIconErrorCodes.redirectInvalid,
          websiteIconErrorMessages.redirectInvalid,
        );
      }
      await requirePublicHostname(requestUrl.hostname);

      let response: Response;
      try {
        signal.throwIfAborted();
        response = await fetchImpl(requestUrl, {
          headers: { Accept: "image/*" },
          redirect: "manual",
          signal,
        });
      } catch {
        throw new RepositoryError(
          websiteIconErrorCodes.fetchFailed,
          websiteIconErrorMessages.fetchFailed,
        );
      }
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location || redirectCount === maxRedirects) break;
        requestUrl = new URL(location, requestUrl);
        continue;
      }

      const contentType = response.headers
        .get("content-type")
        ?.split(";")[0]
        ?.trim()
        .toLowerCase();
      const contentLength = Number(response.headers.get("content-length") ?? 0);
      if (
        !response.ok ||
        !contentType ||
        !storableIconContentTypes.has(contentType) ||
        contentLength > maxIconBytes
      ) {
        break;
      }

      const reader = response.body?.getReader();
      if (!reader) break;

      const chunks: Uint8Array[] = [];
      let byteLength = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          byteLength += value.byteLength;
          if (byteLength > maxIconBytes) {
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      } catch {
        throw new RepositoryError(
          websiteIconErrorCodes.fetchFailed,
          websiteIconErrorMessages.fetchFailed,
        );
      } finally {
        reader.releaseLock();
      }
      if (byteLength === 0 || byteLength > maxIconBytes) break;

      const bytes = new Uint8Array(byteLength);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return { bytes, contentType };
    }

    return null;
  }

  /**
   * 有的网站 Google 只认带 www 的主机（或只认不带的），
   * 用户输入的那个取不到时，再用加上 / 去掉「www.」的主机名试一次。
   */
  async function downloadIcon(website: URL): Promise<StoredIconBytes> {
    const signal = AbortSignal.timeout(timeoutMs);
    const icon = await downloadIconFrom(website, signal);
    if (icon) return icon;

    const alternateWebsiteUrl = toggleWwwWebsiteUrl(website.toString());
    if (alternateWebsiteUrl) {
      const alternateIcon = await downloadIconFrom(
        new URL(alternateWebsiteUrl),
        signal,
      ).catch(() => null);
      if (alternateIcon) return alternateIcon;
    }

    throw new RepositoryError(
      websiteIconErrorCodes.fetchFailed,
      websiteIconErrorMessages.fetchFailed,
    );
  }

  async function storeIcon(
    target: ReturnType<typeof requireStorableWebsite>,
  ): Promise<void> {
    await storage.upload(target.objectKey, await downloadIcon(target.website));
  }

  /**
   * 确保官网头像已存进本项目 Storage，返回公开地址与实际能用的官网写法。
   * 用户可以不写 www：优先用带 www 的写法，取不到再用另一种（有的子域名加了 www 反而不存在）。
   * 已存在时直接返回（不访问 Google）；否则经 Google favicon 服务抓取后写入。
   */
  async function fetchIcon(websiteUrl: string): Promise<WebsiteIcon> {
    const target = requireStorableWebsite(websiteUrl);
    const alternateWebsiteUrl = toggleWwwWebsiteUrl(target.websiteUrl);
    const alternate = alternateWebsiteUrl
      ? requireStorableWebsite(alternateWebsiteUrl)
      : null;
    const candidates = !alternate
      ? [target]
      : wwwPrefix.test(target.website.hostname)
        ? [target, alternate]
        : [alternate, target];
    const toIcon = (candidate: typeof target): WebsiteIcon => ({
      url: candidate.storedUrl,
      websiteUrl: candidate.websiteUrl,
    });

    for (const candidate of candidates) {
      if (await storage.exists(candidate.objectKey)) return toIcon(candidate);
    }
    // 两种写法共用一个超时，最多等 timeoutMs。
    const signal = AbortSignal.timeout(timeoutMs);
    for (const candidate of candidates) {
      // 用户原写法的错误（内网地址、超时等）照常报出；另一种写法失败只换下一个。
      const icon =
        candidate === target
          ? await downloadIconFrom(candidate.website, signal)
          : await downloadIconFrom(candidate.website, signal).catch(() => null);
      if (icon) {
        await storage.upload(candidate.objectKey, icon);
        return toIcon(candidate);
      }
    }
    throw new RepositoryError(
      websiteIconErrorCodes.fetchFailed,
      websiteIconErrorMessages.fetchFailed,
    );
  }

  /**
   * 批量补齐（预设商家定时任务用）：先列出 bucket 已有对象，只抓缺失的，
   * 同时最多 concurrency 个请求；单个失败只计数不中断。
   */
  async function storeMissingIcons(
    websiteUrls: readonly string[],
    { concurrency = 4, deadline }: { concurrency?: number; deadline?: number },
  ) {
    const existingKeys = await storage.listObjectKeys();
    const targets = new Map<
      string,
      ReturnType<typeof requireStorableWebsite>
    >();
    for (const websiteUrl of websiteUrls) {
      const target = requireStorableWebsite(websiteUrl);
      targets.set(target.objectKey, target);
    }

    const queue = [...targets.values()].filter(
      ({ objectKey }) => !existingKeys.has(objectKey),
    );
    const summary = {
      existing: targets.size - queue.length,
      stored: 0,
      failed: 0,
      skipped: 0,
    };
    async function worker() {
      for (let target = queue.shift(); target; target = queue.shift()) {
        if (deadline !== undefined && Date.now() >= deadline) {
          summary.skipped += 1;
          continue;
        }
        try {
          await storeIcon(target);
          summary.stored += 1;
        } catch {
          summary.failed += 1;
        }
      }
    }
    await Promise.all(Array.from({ length: concurrency }, worker));
    return summary;
  }

  return { fetchIcon, storeMissingIcons };
}

export type WebsiteIconService = ReturnType<typeof createWebsiteIconService>;
