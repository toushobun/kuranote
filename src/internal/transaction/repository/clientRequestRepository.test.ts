// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { RepositoryError } from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { createSupabaseClientRequestRepository } from "internal/transaction/repository/clientRequestRepository";

const requestId = "12700000-0000-4000-8000-000000000001";

function createRepository(result: { data: unknown; error: unknown }) {
  const rpc = vi.fn().mockResolvedValue(result);
  const logger = { error: vi.fn() } as unknown as Logger;
  const repository = createSupabaseClientRequestRepository(
    { rpc } as unknown as AuthenticatedSupabaseClient,
    logger,
  );
  return { logger, repository, rpc };
}

describe("createSupabaseClientRequestRepository", () => {
  it("已写入时返回记录 ID", async () => {
    const { repository, rpc } = createRepository({
      data: "00000000-0000-4000-8000-000000009001",
      error: null,
    });

    await expect(repository.findAppliedRecordId(requestId)).resolves.toBe(
      "00000000-0000-4000-8000-000000009001",
    );
    expect(rpc).toHaveBeenCalledWith("get_applied_client_request", {
      p_request_id: requestId,
    });
  });

  it("没写入过时返回 null", async () => {
    const { repository } = createRepository({ data: null, error: null });

    await expect(repository.findAppliedRecordId(requestId)).resolves.toBeNull();
  });

  it("查询失败时转换为 RepositoryError 并记录日志", async () => {
    const { logger, repository } = createRepository({
      data: null,
      error: { code: "57014", message: "canceled" },
    });

    await expect(repository.findAppliedRecordId(requestId)).rejects.toThrow(
      RepositoryError,
    );
    expect(logger.error).toHaveBeenCalledOnce();
  });
});
