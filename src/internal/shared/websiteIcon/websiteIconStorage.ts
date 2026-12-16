import "server-only";

import { websiteIconErrorCodes, websiteIconErrorMessages } from "./errors";
import { RepositoryError } from "internal/shared/errors/appError";
import { createServiceRoleSupabaseClient } from "internal/shared/supabase/serviceRoleClient";
import { websiteIconBucket } from "utils/websiteIcons";

/** 头像在浏览器与 CDN 的缓存时间：同一官网的对象写入后不再覆盖。 */
const iconCacheControlSeconds = 30 * 24 * 60 * 60;
const listPageSize = 1000;

export type StoredIconBytes = { bytes: Uint8Array; contentType: string };

export type WebsiteIconStorage = {
  exists(objectKey: string): Promise<boolean>;
  listObjectKeys(): Promise<Set<string>>;
  /** 已存在（并发写入）视为成功，不覆盖。 */
  upload(objectKey: string, icon: StoredIconBytes): Promise<void>;
};

function storageError(): RepositoryError {
  return new RepositoryError(
    websiteIconErrorCodes.storageFailed,
    websiteIconErrorMessages.fetchFailed,
  );
}

/**
 * website-icons bucket 只允许 service role 写入，因此这里显式使用 service-role Client；
 * 只做固定 bucket 内按官网主机名命名的对象读写，不接受调用方传入 bucket 或任意路径。
 */
export function createWebsiteIconStorage(): WebsiteIconStorage {
  const bucket = () =>
    createServiceRoleSupabaseClient().storage.from(websiteIconBucket);

  return {
    async exists(objectKey) {
      const { data } = await bucket()
        .exists(objectKey)
        .catch(() => {
          throw storageError();
        });
      return data;
    },

    async listObjectKeys() {
      const keys = new Set<string>();
      for (let offset = 0; ; offset += listPageSize) {
        const { data, error } = await bucket().list("", {
          limit: listPageSize,
          offset,
        });
        if (error) throw storageError();
        for (const object of data) keys.add(object.name);
        if (data.length < listPageSize) return keys;
      }
    },

    async upload(objectKey, { bytes, contentType }) {
      const { error } = await bucket().upload(objectKey, bytes, {
        cacheControl: String(iconCacheControlSeconds),
        contentType,
        upsert: false,
      });
      if (!error) return;
      // 同一官网被并发写入时后到的一方会收到 409，对象已在，视为成功。
      if (String((error as { statusCode?: unknown }).statusCode) === "409") {
        return;
      }
      throw storageError();
    },
  };
}
