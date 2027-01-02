// @vitest-environment node

import { defaultPickerPreferences } from "internal/user";
import { describe, expect, it, vi } from "vitest";

import {
  currentLedgerErrorCodes,
  currentLedgerLoadErrorMessages,
  currentLedgerWriteErrorMessages,
} from "internal/ledger/errors/currentLedger";
import { createSupabaseCurrentLedgerRepository } from "internal/ledger/repository/currentLedgerRepository";
import type { Logger } from "internal/shared/logging/logger";
import { createSupabaseMock } from "test/supabaseMock";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";

function createLogger(): Logger {
  return { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
}

describe("createSupabaseCurrentLedgerRepository", () => {
  it("两条上下文查询并行发出，不等待用户查询完成", async () => {
    let releaseAppUser: () => void = () => undefined;
    const appUserPending = new Promise<void>((resolve) => {
      releaseAppUser = resolve;
    });
    const beforeQueryResponse = vi.fn(async (table: string) => {
      if (table === "app_user") await appUserPending;
    });
    const supabase = createSupabaseMock({
      beforeQueryResponse,
      queryResponses: [{ data: [] }, { data: [] }],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    const context = repository.getContext(userId, "user@example.com");
    try {
      await vi.waitFor(() => {
        expect(beforeQueryResponse).toHaveBeenCalledWith("app_user");
        expect(beforeQueryResponse).toHaveBeenCalledWith("ledger_member");
      });
    } finally {
      releaseAppUser();
      await context;
    }
  });

  it("getContext 遇到非法配色时记录警告并回退默认值", async () => {
    const logger = createLogger();
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [
            {
              current_ledger_id: null,
              transaction_color_scheme: "unexpected",
            },
          ],
        },
        { data: [] },
      ],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      logger,
    );

    await expect(
      repository.getContext(userId, "user@example.com"),
    ).resolves.toEqual({
      pickerPreferences: defaultPickerPreferences,
      currentLedger: null,
      email: "user@example.com",
      ledgers: [],
      transactionColorScheme: "expense_green_income_red",
      userId,
    });
    expect(logger.warn).toHaveBeenCalledWith(
      "[ledger] invalid transaction color scheme in current user context",
      { userId },
    );
  });

  it("getContext 遇到非法主题 key 时记录警告并回退默认主题", async () => {
    const logger = createLogger();
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [
            {
              current_ledger_id: null,
              theme_key: "unexpected",
              transaction_color_scheme: "expense_green_income_red",
            },
          ],
        },
        { data: [] },
      ],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      logger,
    );

    await expect(
      repository.getContext(userId, "user@example.com"),
    ).resolves.toMatchObject({ themeKey: "amberWarmth" });
    expect(logger.warn).toHaveBeenCalledWith(
      "[ledger] invalid theme key in current user context",
      { userId },
    );
  });

  it("getContext 返回 app_user 中保存的主题 key", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [
            {
              current_ledger_id: null,
              theme_key: "deepSeaStarlight",
              transaction_color_scheme: "expense_green_income_red",
            },
          ],
        },
        { data: [] },
      ],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.getContext(userId, "user@example.com"),
    ).resolves.toMatchObject({ themeKey: "deepSeaStarlight" });
    expect(supabase.queries[0].calls).toContainEqual({
      args: [
        "current_ledger_id, transaction_color_scheme, theme_key, locale, merchant_picker_columns, category_picker_columns, account_picker_columns, frequent_merchant_count, recommended_account_count",
      ],
      method: "select",
    });
  });

  it("只读取目标成员与目标账本并返回访问上下文", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: { role: "admin" } },
        {
          data: {
            base_currency: "JPY",
            id: ledgerId,
            multi_account_payment_enabled: true,
            name: "家庭账本",
            transaction_item_special_status_enabled: true,
          },
        },
      ],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.findAccessibleLedger(ledgerId, userId),
    ).resolves.toEqual({
      baseCurrency: "JPY",
      currentUserId: userId,
      currentUserRole: "admin",
      id: ledgerId,
      multiAccountPaymentEnabled: true,
      name: "家庭账本",
      transactionItemSpecialStatusEnabled: true,
    });
  });

  it("不是目标账本成员时不再查询账本详情", async () => {
    const supabase = createSupabaseMock({ queryResponses: [{ data: null }] });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.findAccessibleLedger(ledgerId, userId),
    ).resolves.toBeNull();
    expect(supabase.from).toHaveBeenCalledOnce();
  });

  it("目标成员查询失败时转换为安全 RepositoryError", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { error: { code: "XX000", message: "private database message" } },
      ],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.findAccessibleLedger(ledgerId, userId),
    ).rejects.toMatchObject({
      code: "current_ledger_member_lookup_failed",
      message: currentLedgerLoadErrorMessages.memberLoadFailed,
    });
  });

  it("分别读取成员状态与账本状态", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: { ledger_id: ledgerId } },
        { data: { id: ledgerId } },
      ],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(repository.isActiveMember(ledgerId, userId)).resolves.toBe(
      true,
    );
    await expect(repository.isLedgerActive(ledgerId)).resolves.toBe(true);
  });

  it("成员查询失败不会伪装为非成员", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { error: { code: "XX000", message: "private database message" } },
      ],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.isActiveMember(ledgerId, userId),
    ).rejects.toMatchObject({
      code: "current_ledger_member_lookup_failed",
      message: currentLedgerLoadErrorMessages.memberLoadFailed,
    });
  });

  it("更新成功时返回 ok", async () => {
    const supabase = createSupabaseMock({ queryResponses: [{ count: 1 }] });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.updateCurrentLedger({ ledgerId, userId }),
    ).resolves.toEqual({ ok: true });
  });

  it("更新行数异常时返回 update_failed", async () => {
    const supabase = createSupabaseMock({ queryResponses: [{ count: 0 }] });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );
    await expect(
      repository.updateCurrentLedger({ ledgerId, userId }),
    ).resolves.toEqual({
      code: currentLedgerErrorCodes.updateFailed,
      ok: false,
    });
  });

  it("更新查询失败转换为安全 RepositoryError", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { error: { code: "XX000", message: "private database message" } },
      ],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.updateCurrentLedger({ ledgerId, userId }),
    ).rejects.toMatchObject({
      code: "current_ledger_update_failed",
      message: currentLedgerWriteErrorMessages.updateFailed,
    });
  });
});

describe("createSupabaseCurrentLedgerRepository 创建中账本边界", () => {
  const completedFilter = { args: ["setup_status", "completed"], method: "eq" };

  it("getContext 的内嵌账本查询排除归档与创建中的账本", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: [{ current_ledger_id: ledgerId }] },
        { data: [] },
      ],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.getContext(userId, "user@example.com"),
    ).resolves.toMatchObject({ currentLedger: null, ledgers: [] });
    expect(supabase.queries).toHaveLength(2);
    expect(supabase.queries[1].table).toBe("ledger_member");
    expect(supabase.queries[1].calls).toContainEqual({
      args: [
        "ledger_id, role, ledger!inner(id, name, base_currency, transaction_item_special_status_enabled, multi_account_payment_enabled)",
      ],
      method: "select",
    });
    expect(supabase.queries[1].calls).toContainEqual({
      args: ["ledger.is_archived", false],
      method: "eq",
    });
    expect(supabase.queries[1].calls).toContainEqual({
      args: ["ledger.setup_status", "completed"],
      method: "eq",
    });
  });

  it("findAccessibleLedger 只返回已完成创建的账本", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [{ data: { role: "owner" } }, { data: null }],
    });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(
      repository.findAccessibleLedger(ledgerId, userId),
    ).resolves.toBeNull();
    expect(supabase.queries[1].calls).toContainEqual(completedFilter);
  });

  it("isLedgerActive 把创建中账本视为不可切换", async () => {
    const supabase = createSupabaseMock({ queryResponses: [{ data: null }] });
    const repository = createSupabaseCurrentLedgerRepository(
      supabase.client as never,
      createLogger(),
    );

    await expect(repository.isLedgerActive(ledgerId)).resolves.toBe(false);
    expect(supabase.queries[0].calls).toContainEqual(completedFilter);
  });
});
