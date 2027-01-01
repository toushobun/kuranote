import { randomUUID } from "node:crypto";

import { entityAvatarErrorCodes, entityAvatarErrorMessages } from "./errors";
import {
  createEntityAvatarStorage,
  type EntityAvatarStorage,
} from "./entityAvatarStorage";
import {
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import {
  createSafeImageFetcher,
  type FetchedImage,
  type SafeImageFetchDependencies,
} from "internal/shared/websiteIcon/safeImageFetch";
import { getReusableWebsiteIconUrl } from "internal/shared/websiteIcon/websiteIconService";
import {
  buildEntityAvatarObjectPath,
  buildEntityAvatarUrl,
  entityAvatarImageMaxBytes,
  getPresetAvatarIconName,
  isEntityAvatarImageMimeType,
  isLedgerEntityAvatarUrl,
} from "utils/entityAvatarIcon";

const imageFetchTimeoutMs = 8_000;
/** 图片网址下载后交给浏览器压缩，原图上限放宽一些。 */
const maxDownloadBytes = 5 * 1024 * 1024;
const maxRedirects = 3;
const downloadableContentTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

type EntityAvatarServiceDependencies = SafeImageFetchDependencies & {
  randomId?: () => string;
  storage?: EntityAvatarStorage;
  timeoutMs?: number;
};

function imageInvalid() {
  return new ValidationError(
    entityAvatarErrorCodes.imageInvalid,
    entityAvatarErrorMessages.imageInvalid,
  );
}

/** 按文件头确认确实是声明的格式（WebP：RIFF....WEBP；JPEG：FF D8 FF）。 */
function hasImageSignature(bytes: Uint8Array, contentType: string) {
  if (contentType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...bytes.subarray(start, end));
  return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
}

/**
 * 表单带回的头像地址只认三种：本账本的自己的图片、清单里的预设图标、该官网的网站图标；
 * 其余（包括别的账本的图片、任意外部地址）一律当作没有头像。
 */
export function resolveEntityAvatarIconUrl({
  ledgerId,
  previewIconUrl,
  websiteUrl,
}: {
  ledgerId: string;
  previewIconUrl: string | null | undefined;
  websiteUrl: string | null | undefined;
}): string | null {
  if (!previewIconUrl) return null;
  if (getPresetAvatarIconName(previewIconUrl)) return previewIconUrl;
  if (isLedgerEntityAvatarUrl(previewIconUrl, ledgerId)) return previewIconUrl;
  return websiteUrl
    ? getReusableWebsiteIconUrl(websiteUrl, previewIconUrl)
    : null;
}

/** 商家 / 账户头像的自己的图片（#1149）：保存上传的图片、按图片网址下载原图。 */
export function createEntityAvatarService({
  fetchImpl,
  lookup,
  randomId = randomUUID,
  storage = createEntityAvatarStorage(),
  timeoutMs = imageFetchTimeoutMs,
}: EntityAvatarServiceDependencies = {}) {
  const imageFetcher = createSafeImageFetcher({ fetchImpl, lookup });

  /** 保存浏览器已压缩好的图片，返回公开地址（保存账户 / 商家时作为头像地址带回）。 */
  async function uploadImage({
    bytes,
    contentType,
    ledgerId,
  }: {
    bytes: Uint8Array;
    contentType: string;
    ledgerId: string;
  }): Promise<string> {
    if (
      !isEntityAvatarImageMimeType(contentType) ||
      bytes.byteLength === 0 ||
      bytes.byteLength > entityAvatarImageMaxBytes ||
      !hasImageSignature(bytes, contentType)
    ) {
      throw imageInvalid();
    }
    const extension = contentType === "image/webp" ? "webp" : "jpg";
    const objectPath = buildEntityAvatarObjectPath(
      ledgerId,
      `${randomId()}.${extension}`,
    );
    const url = buildEntityAvatarUrl(objectPath);
    if (!url) {
      throw new RepositoryError(
        entityAvatarErrorCodes.storageFailed,
        entityAvatarErrorMessages.storageFailed,
      );
    }
    await storage.upload(objectPath, { bytes, contentType });
    return url;
  }

  /** 按图片网址下载原图（经公网与重定向检查），交给浏览器压缩后再 uploadImage。 */
  async function downloadImage(imageUrl: string): Promise<FetchedImage> {
    let url: URL;
    try {
      url = new URL(imageUrl.trim());
    } catch {
      url = new URL("invalid:");
    }
    const requireAllowedUrl = (requestUrl: URL) => {
      if (
        !["http:", "https:"].includes(requestUrl.protocol) ||
        requestUrl.username ||
        requestUrl.password
      ) {
        throw new ValidationError(
          entityAvatarErrorCodes.imageUrlInvalid,
          entityAvatarErrorMessages.imageUrlInvalid,
        );
      }
    };
    requireAllowedUrl(url);

    const image = await imageFetcher.fetchImage(url, {
      contentTypes: downloadableContentTypes,
      maxBytes: maxDownloadBytes,
      maxRedirects,
      networkError: () =>
        new RepositoryError(
          entityAvatarErrorCodes.imageFetchFailed,
          entityAvatarErrorMessages.imageFetchFailed,
        ),
      requireAllowedUrl,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!image) {
      throw new ValidationError(
        entityAvatarErrorCodes.imageFetchFailed,
        entityAvatarErrorMessages.imageFetchFailed,
      );
    }
    return image;
  }

  return { downloadImage, uploadImage };
}

export type EntityAvatarService = ReturnType<typeof createEntityAvatarService>;
