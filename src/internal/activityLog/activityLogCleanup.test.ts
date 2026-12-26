import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("internal/shared/supabase/serviceRoleClient", () => ({
  createServiceRoleSupabaseClient: vi.fn(),
}));

import { executeActivityLogCleanup } from "./activityLogCleanup";

function client(result: { data: unknown; error: unknown }) {
  const rpc = vi.fn().mockResolvedValue(result);
  return { client: { rpc } as unknown as SupabaseClient, rpc };
}

describe("executeActivityLogCleanup", () => {
  it("调用清理函数并返回清掉的快照数、删除数与彻底删除的件数", async () => {
    const { client: supabase, rpc } = client({
      data: {
        cleared: 5,
        deleted: 2,
        purged: { accounts: 1, merchants: 3, records: 4 },
      },
      error: null,
    });

    await expect(executeActivityLogCleanup(supabase)).resolves.toEqual({
      cleared: 5,
      deleted: 2,
      purged: {
        accounts: 1,
        aliases: 0,
        categories: 0,
        failed: 0,
        merchantTags: 0,
        merchants: 3,
        records: 4,
      },
    });
    expect(rpc).toHaveBeenCalledWith("cleanup_ledger_activity");
  });

  it("出错时抛出", async () => {
    const { client: supabase } = client({
      data: null,
      error: { message: "x" },
    });

    await expect(executeActivityLogCleanup(supabase)).rejects.toThrow(
      "activity_log_cleanup_failed",
    );
  });
});
