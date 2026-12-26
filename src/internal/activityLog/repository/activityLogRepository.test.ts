import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { activityLogErrorCodes } from "internal/activityLog/errors";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";

import {
  createSupabaseActivityLogRepository,
  toLedgerActivity,
} from "./activityLogRepository";

vi.mock("server-only", () => ({}));

const logger = { error: vi.fn() } as unknown as Logger;

/** from(table) 的链式查询：最后一次调用（await）返回 tables[table]。 */
function createClient(
  tables: Record<string, { data: unknown; error: unknown }> = {},
  rpcResult: { data: unknown; error: unknown } = { data: null, error: null },
) {
  const rpc = vi.fn().mockResolvedValue(rpcResult);
  const from = vi.fn((table: string) => {
    const result = tables[table] ?? { data: [], error: null };
    const chain: Record<string, unknown> = {};
    for (const method of ["select", "eq", "in"]) {
      chain[method] = vi.fn(() => chain);
    }
    chain.then = (resolve: (value: unknown) => unknown) => resolve(result);
    return chain;
  });
  return { client: { from, rpc } as unknown as SupabaseClient, from, rpc };
}

describe("toLedgerActivity", () => {
  it("把 numeric 字符串转成数字，摘要与快照分开", () => {
    const activity = toLedgerActivity({
      actorUserId: "user-a",
      createdAt: "2026-12-23T00:00:00Z",
      id: "a",
      targetCount: "1" as unknown as number,
      targets: [
        {
          after: {
            attachments: [],
            items: [
              {
                accountId: null,
                amount: "1580" as unknown as number,
                balanceDelta: null,
                categoryId: "c",
                id: "i",
              },
            ],
            merchantId: "m",
            note: null,
            payments: [
              { accountId: "acc", amount: "1580" as unknown as number },
            ],
            status: "active",
            transactionAt: "2026-12-23T00:00:00Z",
            type: "normal",
          },
          before: null,
          change: "create",
          summary: {
            after: {
              accountId: "acc",
              amount: "1580" as unknown as number,
              merchantId: "m",
              transactionAt: "2026-12-23T00:00:00Z",
              type: "normal",
            },
            before: null,
          },
          targetId: "r",
          targetType: "transaction_record",
          undoStatus: "ok",
        },
      ],
      undoOf: null,
      undoneAt: null,
      undoneBy: null,
    });

    const [target] = activity.targets;
    if (target.targetType !== "transaction_record") throw new Error("type");
    expect(activity.targetCount).toBe(1);
    expect(target.after?.amount).toBe(1580);
    expect(target.afterSnapshot?.items[0].amount).toBe(1580);
    expect(target.afterSnapshot?.payments[0].amount).toBe(1580);
    expect(target.beforeSnapshot).toBeNull();
  });

  it("导入摘要的笔数转成数字", () => {
    const activity = toLedgerActivity({
      actorUserId: "user-a",
      createdAt: "2026-12-23T00:00:00Z",
      id: "a",
      targetCount: 1,
      targets: [
        {
          after: null,
          before: null,
          change: "create",
          summary: {
            after: {
              failureCount: "2" as unknown as number,
              name: "随手记.xlsx",
              role: null,
              successCount: "120" as unknown as number,
            },
            before: null,
          },
          targetId: "job",
          targetType: "import",
          undoStatus: "unsupported",
        },
      ],
      undoOf: null,
      undoneAt: null,
      undoneBy: null,
    });

    const [target] = activity.targets;
    if (target.targetType !== "import") throw new Error("type");
    expect(target.after).toEqual({
      failureCount: 2,
      name: "随手记.xlsx",
      role: null,
      successCount: 120,
    });
    expect(target.afterSnapshot).toBeNull();
  });
});

describe("createSupabaseActivityLogRepository", () => {
  it("按筛选与游标读取一页", async () => {
    const { client, rpc } = createClient({}, { data: [], error: null });

    await createSupabaseActivityLogRepository(client, logger).loadPage({
      actorUserId: "user-a",
      before: { createdAt: "2026-12-23T00:00:00Z", id: "a" },
      day: "2026-12-22",
      ledgerId: "ledger-1",
      limit: 20,
      targetType: "merchant",
    });

    expect(rpc).toHaveBeenCalledWith("load_ledger_activities", {
      p_actor_user_id: "user-a",
      p_before_created_at: "2026-12-23T00:00:00Z",
      p_before_id: "a",
      p_day: "2026-12-22",
      p_ledger_id: "ledger-1",
      p_limit: 20,
      p_target_type: "merchant",
      p_time_zone: "Asia/Tokyo",
    });
  });

  it("按东京时间读取每天的条数", async () => {
    const dayCounts = [{ count: 2, day: "2026-12-22" }];
    const { client, rpc } = createClient({}, { data: dayCounts, error: null });

    await expect(
      createSupabaseActivityLogRepository(client, logger).loadDayCounts({
        actorUserId: null,
        ledgerId: "ledger-1",
        targetType: null,
      }),
    ).resolves.toEqual(dayCounts);
    expect(rpc).toHaveBeenCalledWith("load_ledger_activity_day_counts", {
      p_actor_user_id: null,
      p_ledger_id: "ledger-1",
      p_target_type: null,
      p_time_zone: "Asia/Tokyo",
    });
  });

  it("成员名优先用账本里的显示名，颜色无效时为空", async () => {
    const { client } = createClient({
      app_user: {
        data: [
          { avatar_url: null, display_name: "鄧淞文", id: "user-a" },
          { avatar_url: "https://x/y.png", display_name: "Mei", id: "user-b" },
        ],
        error: null,
      },
      ledger_member_display_setting: {
        data: [
          { display_color: "sky", display_name: "鄧", user_id: "user-a" },
          { display_color: "unknown", display_name: " ", user_id: "user-b" },
        ],
        error: null,
      },
    });

    await expect(
      createSupabaseActivityLogRepository(client, logger).findMembers(
        "ledger-1",
        ["user-a", "user-b", "user-a"],
      ),
    ).resolves.toEqual([
      { avatarUrl: null, color: "sky", name: "鄧", userId: "user-a" },
      {
        avatarUrl: "https://x/y.png",
        color: null,
        name: "Mei",
        userId: "user-b",
      },
    ]);
  });

  it("商家名称用首选别名", async () => {
    const { client } = createClient({
      account: {
        data: [{ currency: "JPY", id: "acc", name: "现金" }],
        error: null,
      },
      merchant: {
        data: [
          { id: "m1", name: "FamilyMart" },
          { id: "m2", name: "优衣库" },
        ],
        error: null,
      },
      merchant_alias: {
        data: [{ alias: "全家", merchant_id: "m1" }],
        error: null,
      },
    });

    await expect(
      createSupabaseActivityLogRepository(client, logger).findNames({
        accountIds: ["acc"],
        categoryIds: [],
        merchantIds: ["m1", "m2"],
      }),
    ).resolves.toEqual({
      accounts: { acc: { currency: "JPY", name: "现金" } },
      categories: {},
      merchants: { m1: "全家", m2: "优衣库" },
    });
  });

  it.each([
    [activityLogErrorCodes.notFound, NotFoundError],
    [activityLogErrorCodes.undoForbidden, AuthorizationError],
    [activityLogErrorCodes.undoExpired, ConflictError],
    [activityLogErrorCodes.undoUnavailable, ConflictError],
  ])("撤回失败 %s 转成对应错误", async (code, ErrorType) => {
    const { client } = createClient(
      {},
      { data: null, error: { code: "P0001", details: code } },
    );

    await expect(
      createSupabaseActivityLogRepository(client, logger).undo("a"),
    ).rejects.toBeInstanceOf(ErrorType);
  });

  it("撤回成功返回撤回与跳过的笔数", async () => {
    const { client, rpc } = createClient(
      {},
      { data: { skipped: "1", undone: "2" }, error: null },
    );

    await expect(
      createSupabaseActivityLogRepository(client, logger).undo("a"),
    ).resolves.toEqual({ skipped: 1, undone: 2 });
    expect(rpc).toHaveBeenCalledWith("undo_ledger_activity", {
      p_activity_id: "a",
    });
  });

  it("未知错误不泄露原始信息", async () => {
    const { client } = createClient(
      {},
      {
        data: null,
        error: { code: "XX000", details: "secret", message: "boom" },
      },
    );

    await expect(
      createSupabaseActivityLogRepository(client, logger).undo("a"),
    ).rejects.toMatchObject({ code: activityLogErrorCodes.undoFailed });
  });
});
