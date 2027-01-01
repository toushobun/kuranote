import "server-only";

import { entityAvatarErrorCodes, entityAvatarErrorMessages } from "./errors";
import { RepositoryError } from "internal/shared/errors/appError";
import { createServiceRoleSupabaseClient } from "internal/shared/supabase/serviceRoleClient";
import { entityAvatarBucket } from "utils/entityAvatarIcon";

/** 对象写入后不再覆盖（文件名随机），浏览器与 CDN 可以长期缓存。 */
const avatarCacheControlSeconds = 365 * 24 * 60 * 60;

export type EntityAvatarStorage = {
  upload(
    objectPath: string,
    image: { bytes: Uint8Array; contentType: string },
  ): Promise<void>;
};

/**
 * entity-avatars bucket 不给前端写入策略，只由服务端（已确认账本管理权限后）用 service role 写入；
 * 路径由服务端生成（账本 id/随机名），不接受调用方传入。
 */
export function createEntityAvatarStorage(): EntityAvatarStorage {
  return {
    async upload(objectPath, { bytes, contentType }) {
      const { error } = await createServiceRoleSupabaseClient()
        .storage.from(entityAvatarBucket)
        .upload(objectPath, bytes, {
          cacheControl: String(avatarCacheControlSeconds),
          contentType,
          upsert: false,
        })
        .catch(() => ({ error: true }));
      if (error) {
        throw new RepositoryError(
          entityAvatarErrorCodes.storageFailed,
          entityAvatarErrorMessages.storageFailed,
        );
      }
    },
  };
}
