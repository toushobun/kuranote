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
  url: string;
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

/** example.com ⇄ www.example.com；IP 地址或去掉后不像域名时返回 null。 */
function toggleWwwHostname(website: URL): URL | null {
  const hostname = website.hostname;
  if (isIP(hostname.replace(/^\[|\]$/g, ""))) return null;

  const alternateHostname = hostname.startsWith("www.")
    ? hostname.slice("www.".length)
    : `www.${hostname}`;
  if (!alternateHostname.includes(".")) return null;

  const alternateWebsite = new URL(website);
  alternateWebsite.hostname = alternateHostname;
  return alternateWebsite;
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
    return { objectKey, storedUrl, website };
  }

  /**
   * 向 Google 请求一个官网的图标。Google 明确答复「没有图标」（404、类型不对、空内容等）时
   * 返回 null，交给调用方换网址再试；网络失败、超时、跳转异常照常抛错。
   */
  async function downloadIconFrom(
    website: URL,
  ): Promise<StoredIconBytes | null> {
    await requirePublicHostname(website.hostname);

    let requestUrl = buildGoogleFaviconUrl(website.toString());
    const signal = AbortSignal.timeout(timeoutMs);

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
    const icon = await downloadIconFrom(website);
    if (icon) return icon;

    const alternateWebsite = toggleWwwHostname(website);
    if (alternateWebsite) {
      const alternateIcon = await downloadIconFrom(alternateWebsite).catch(
        () => null,
      );
      if (alternateIcon) return alternateIcon;
    }

    throw new RepositoryError(
      websiteIconErrorCodes.fetchFailed,
      websiteIconErrorMessages.fetchFailed,
    );
  }

  async function storeIcon(
    target: ReturnType<typeof requireStorableWebsite>,
  ): Promise<WebsiteIcon> {
    await storage.upload(target.objectKey, await downloadIcon(target.website));
    return { url: target.storedUrl };
  }

  /**
   * 确保官网头像已存进本项目 Storage，返回公开地址。
   * 已存在时直接返回（不访问 Google）；否则经 Google favicon 服务抓取一次后写入。
   */
  async function fetchIcon(websiteUrl: string): Promise<WebsiteIcon> {
    const target = requireStorableWebsite(websiteUrl);
    if (await storage.exists(target.objectKey))
      return { url: target.storedUrl };
    return storeIcon(target);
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
