import { translate } from "i18n/translate";
import "server-only";

import { z } from "zod";

import type { AuthenticatedApiToken } from "internal/apiToken/entity/apiToken";
import { apiTokenErrorCodes } from "internal/apiToken/errors";
import type { Logger } from "internal/shared/logging/logger";
import { createServiceRoleSupabaseClient } from "internal/shared/supabase/serviceRoleClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";

const authenticatedRowSchema = z.object({
  can_write: z.boolean(),
  ledger_id: z.string().uuid(),
  token_id: z.string().uuid(),
  user_id: z.string().uuid(),
});

export interface ApiTokenAuthRepository {
  /** 令牌有效时返回令牌信息（并更新上次使用时间），否则返回 null。 */
  authenticate(tokenHash: string): Promise<AuthenticatedApiToken | null>;
}

/**
 * 请求还没有用户身份时按令牌哈希找到令牌，只能用 service-role Client；
 * 只调用 authenticate_api_token 这一个函数（只授权给 service_role）。
 */
export function createSupabaseApiTokenAuthRepository(
  logger: Logger,
  createClient = createServiceRoleSupabaseClient,
): ApiTokenAuthRepository {
  return {
    async authenticate(tokenHash) {
      const { data, error } = await createClient().rpc(
        "authenticate_api_token",
        { p_token_hash: tokenHash },
      );
      const parsed = authenticatedRowSchema.array().safeParse(data);
      if (error || !parsed.success) {
        logger.error("[apiToken] authenticate failed", {
          operation: "authenticate",
        });
        throw toRepositoryError(
          apiTokenErrorCodes.loadFailed,
          translate("apiToken.errors.loadFailed"),
        );
      }
      const [row] = parsed.data;
      if (!row) return null;
      return {
        canWrite: row.can_write,
        ledgerId: row.ledger_id,
        tokenId: row.token_id,
        userId: row.user_id,
      };
    },
  };
}
