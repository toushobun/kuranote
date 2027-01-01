import { translate } from "i18n/translate";
import "server-only";

import { z } from "zod";

import type { ApiTokenSummary } from "internal/apiToken/entity/apiToken";
import { apiTokenErrorCodes } from "internal/apiToken/errors";
import type { Logger } from "internal/shared/logging/logger";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";

const tokenColumns =
  "id,ledger_id,name,token_prefix,can_write,expires_at,last_used_at,revoked_at,created_at";

const tokenRowSchema = z.object({
  can_write: z.boolean(),
  created_at: z.string(),
  expires_at: z.string().nullable(),
  id: z.string().uuid(),
  last_used_at: z.string().nullable(),
  ledger_id: z.string().uuid(),
  name: z.string(),
  revoked_at: z.string().nullable(),
  token_prefix: z.string(),
});

function toSummary(row: z.infer<typeof tokenRowSchema>): ApiTokenSummary {
  return {
    canWrite: row.can_write,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    id: row.id,
    lastUsedAt: row.last_used_at,
    ledgerId: row.ledger_id,
    name: row.name,
    revokedAt: row.revoked_at,
    tokenPrefix: row.token_prefix,
  };
}

export type NewApiToken = {
  canWrite: boolean;
  expiresAt: string | null;
  ledgerId: string;
  name: string;
  tokenHash: string;
  tokenPrefix: string;
  userId: string;
};

export interface ApiTokenRepository {
  listByUser(userId: string): Promise<ApiTokenSummary[]>;
  insert(token: NewApiToken): Promise<ApiTokenSummary>;
  /** 作废成功返回 true；令牌不存在或已作废返回 false。 */
  revoke(userId: string, tokenId: string): Promise<boolean>;
}

/** 网页里管理自己的令牌：用当前用户的 Client，RLS 限定只能碰自己的令牌。 */
export function createSupabaseApiTokenRepository(
  supabase: AuthenticatedSupabaseClient,
  logger: Logger,
): ApiTokenRepository {
  function fail(operation: string, code: string, message: string) {
    logger.error("[apiToken] repository operation failed", { operation });
    return toRepositoryError(code, message);
  }

  return {
    async listByUser(userId) {
      const { data, error } = await supabase
        .from("api_token")
        .select(tokenColumns)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      const parsed = tokenRowSchema.array().safeParse(data);
      if (error || !parsed.success) {
        throw fail(
          "list",
          apiTokenErrorCodes.loadFailed,
          translate("apiToken.errors.loadFailed"),
        );
      }
      return parsed.data.map(toSummary);
    },

    async insert(token) {
      const { data, error } = await supabase
        .from("api_token")
        .insert({
          can_write: token.canWrite,
          expires_at: token.expiresAt,
          ledger_id: token.ledgerId,
          name: token.name,
          token_hash: token.tokenHash,
          token_prefix: token.tokenPrefix,
          user_id: token.userId,
        })
        .select(tokenColumns)
        .single();
      const parsed = tokenRowSchema.safeParse(data);
      if (error || !parsed.success) {
        throw fail(
          "insert",
          apiTokenErrorCodes.createFailed,
          translate("apiToken.errors.createFailed"),
        );
      }
      return toSummary(parsed.data);
    },

    async revoke(userId, tokenId) {
      const { data, error } = await supabase
        .from("api_token")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", tokenId)
        .eq("user_id", userId)
        .is("revoked_at", null)
        .select("id");
      if (error || !Array.isArray(data)) {
        throw fail(
          "revoke",
          apiTokenErrorCodes.revokeFailed,
          translate("apiToken.errors.revokeFailed"),
        );
      }
      return data.length > 0;
    },
  };
}
