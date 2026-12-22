import type { Logger } from "internal/shared/logging/logger";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";
import { queuedTransactionErrorMessages } from "internal/transaction/errors";

export interface ClientRequestRepository {
  /** 这次保存已经写入时返回写入的记录 ID，没写入过返回 null。 */
  findAppliedRecordId(requestId: string): Promise<string | null>;
}

/**
 * 记账后台上传（#1270）的请求 ID 查询。写入时的登记由数据库触发器
 * 读取请求头 x-client-request-id 完成，这里只负责重发前确认结果。
 */
export function createSupabaseClientRequestRepository(
  supabase: AuthenticatedSupabaseClient,
  logger: Logger,
): ClientRequestRepository {
  return {
    async findAppliedRecordId(requestId) {
      const { data, error } = await supabase.rpc("get_applied_client_request", {
        p_request_id: requestId,
      });
      if (error) {
        logger.error("[transaction] failed to find applied client request", {
          databaseCode: error.code,
        });
        throw toRepositoryError(
          "client_request_lookup_failed",
          queuedTransactionErrorMessages.lookupFailed,
        );
      }
      return typeof data === "string" ? data : null;
    },
  };
}
