import { isIP } from "node:net";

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
  createSafeImageFetcher,
  type SafeImageFetchDependencies,
} from "./safeImageFetch";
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

type WebsiteIconServiceDependencies = SafeImageFetchDependencies & {
  timeoutMs?: number;
  storage?: WebsiteIconStorage;
};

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
  fetchImpl,
  lookup,
  timeoutMs = iconFetchTimeoutMs,
  storage = createWebsiteIconStorage(),
}: WebsiteIconServiceDependencies = {}) {
  const imageFetcher = createSafeImageFetcher({ fetchImpl, lookup });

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
    await imageFetcher.requirePublicHostname(website.hostname);

    return imageFetcher.fetchImage(buildGoogleFaviconUrl(website.toString()), {
      contentTypes: storableIconContentTypes,
      maxBytes: maxIconBytes,
      maxRedirects,
      networkError: () =>
        new RepositoryError(
          websiteIconErrorCodes.fetchFailed,
          websiteIconErrorMessages.fetchFailed,
        ),
      requireAllowedUrl: (requestUrl) => {
        const isAllowedProviderHostname =
          requestUrl.hostname === faviconProviderHostname ||
          faviconRedirectHostnames.has(requestUrl.hostname);
        if (requestUrl.protocol !== "https:" || !isAllowedProviderHostname) {
          throw new RepositoryError(
            websiteIconErrorCodes.redirectInvalid,
            websiteIconErrorMessages.redirectInvalid,
          );
        }
      },
      signal,
    });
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
