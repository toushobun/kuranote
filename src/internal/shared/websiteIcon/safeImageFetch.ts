import { isIP } from "node:net";
import { lookup as nodeLookup } from "node:dns/promises";

import { websiteIconErrorCodes, websiteIconErrorMessages } from "./errors";
import { ValidationError } from "internal/shared/errors/appError";

export type LookupAddress = { address: string; family: number };

export type FetchedImage = { bytes: Uint8Array; contentType: string };

export type SafeImageFetchDependencies = {
  fetchImpl?: typeof fetch;
  lookup?: (hostname: string) => Promise<LookupAddress[]>;
};

export type SafeImageFetchOptions = {
  contentTypes: ReadonlySet<string>;
  maxBytes: number;
  maxRedirects: number;
  /** 网络失败、读取中断时抛出的错误。 */
  networkError: () => Error;
  /** 每一跳（含第一跳）先检查地址，不允许时抛错。 */
  requireAllowedUrl: (url: URL) => void;
  signal: AbortSignal;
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

/**
 * 服务端抓取外部图片的共用安全检查（网站图标、头像图片网址）：
 * 只访问解析到公网地址的主机、手动处理每一跳重定向、限制类型与大小、读取超时由 signal 控制。
 */
export function createSafeImageFetcher({
  fetchImpl = fetch,
  lookup = async (hostname) =>
    nodeLookup(hostname, { all: true, verbatim: true }),
}: SafeImageFetchDependencies = {}) {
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

  /**
   * 下载一张图片。对方明确答复「不是可用的图片」（非 2xx、类型不对、超过大小、空内容、
   * 重定向过多等）时返回 null；地址不允许照常抛错，网络失败抛 networkError()。
   */
  async function fetchImage(
    url: URL,
    {
      contentTypes,
      maxBytes,
      maxRedirects,
      networkError,
      requireAllowedUrl,
      signal,
    }: SafeImageFetchOptions,
  ): Promise<FetchedImage | null> {
    let requestUrl = url;

    for (
      let redirectCount = 0;
      redirectCount <= maxRedirects;
      redirectCount += 1
    ) {
      requireAllowedUrl(requestUrl);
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
        throw networkError();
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
        !contentTypes.has(contentType) ||
        contentLength > maxBytes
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
          if (byteLength > maxBytes) {
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      } catch {
        throw networkError();
      } finally {
        reader.releaseLock();
      }
      if (byteLength === 0 || byteLength > maxBytes) break;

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

  return { fetchImage, requirePublicHostname };
}
