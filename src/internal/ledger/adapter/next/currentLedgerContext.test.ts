import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultPickerPreferences } from "internal/user";
import { routePaths } from "config/paths";
import { currentLedgerLoadErrorMessages } from "internal/ledger/errors/currentLedger";
import { getAuthContext } from "internal/shared/auth/authContext";
import { createSupabaseMock as createQueryMock } from "test/supabaseMock";

type Claims = {
  email?: string;
  sub?: string;
};

type QueryError = {
  message: string;
};

type QueryResponse = {
  data?: unknown;
  error?: QueryError | null;
};

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  createDependencies: vi.fn(),
  logger: {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();

  return {
    ...actual,
    cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
  };
});

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createDependencies,
}));

import {
  getCurrentLedgerContext,
  getCurrentLedgerOrRedirect,
} from "./currentLedgerContext";

function createSupabaseMock({
  claims = { email: "test@example.com", sub: "user-1" },
  claimsError = null,
  queryResponses = [],
}: {
  claims?: Claims | null;
  claimsError?: QueryError | null;
  queryResponses?: QueryResponse[];
}) {
  const supabase = createQueryMock({ queryResponses });
  return {
    ...supabase,
    client: {
      ...supabase.client,
      auth: {
        getClaims: vi.fn(async () => ({
          data: claims ? { claims } : null,
          error: claimsError,
        })),
      },
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createDependencies.mockImplementation(async () => {
    const supabase = await mocks.createClient();
    const auth = await getAuthContext(supabase);

    return {
      auth,
      logger: mocks.logger,
      requestId: "request-1",
      supabase,
    };
  });
});

describe("getCurrentLedgerContext", () => {
  it("未登录时跳转登录页", async () => {
    const supabase = createSupabaseMock({ claims: null });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).rejects.toThrow(
      `redirect:${routePaths.login}`,
    );

    expect(mocks.redirect).toHaveBeenCalledWith(routePaths.login);
    expect(supabase.client.auth.getClaims).toHaveBeenCalledTimes(1);
    expect(supabase.client.from).not.toHaveBeenCalled();
  });

  it("读取 claims 失败时跳转登录页", async () => {
    const supabase = createSupabaseMock({
      claimsError: { message: "claims load failed" },
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).rejects.toThrow(
      `redirect:${routePaths.login}`,
    );

    expect(mocks.redirect).toHaveBeenCalledWith(routePaths.login);
    expect(supabase.client.auth.getClaims).toHaveBeenCalledTimes(1);
    expect(supabase.client.from).not.toHaveBeenCalled();
  });

  it("用户 ID 为空时跳转登录页", async () => {
    const supabase = createSupabaseMock({
      claims: { email: "test@example.com", sub: "" },
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).rejects.toThrow(
      `redirect:${routePaths.login}`,
    );

    expect(mocks.redirect).toHaveBeenCalledWith(routePaths.login);
    expect(supabase.client.auth.getClaims).toHaveBeenCalledTimes(1);
    expect(supabase.client.from).not.toHaveBeenCalled();
  });

  it("没有 active 账本时返回空上下文", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [
            {
              current_ledger_id: null,
              locale: "ja",
              theme_key: "lavenderDream",
              transaction_color_scheme: "expense_red_income_green",
            },
          ],
        },
        { data: [] },
      ],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).resolves.toEqual({
      pickerPreferences: defaultPickerPreferences,
      currentLedger: null,
      email: "test@example.com",
      ledgers: [],
      locale: "ja",
      themeKey: "lavenderDream",
      transactionColorScheme: "expense_red_income_green",
      userId: "user-1",
    });

    expect(
      supabase.queries.map(({ table, calls }) => ({ table, calls })),
    ).toEqual([
      {
        calls: [
          {
            args: [
              "current_ledger_id, transaction_color_scheme, theme_key, locale, merchant_picker_columns, category_picker_columns, account_picker_columns, frequent_merchant_count, recommended_account_count",
            ],
            method: "select",
          },
          { args: ["id", "user-1"], method: "eq" },
        ],
        table: "app_user",
      },
      {
        calls: [
          {
            args: [
              "ledger_id, role, ledger!inner(id, name, base_currency, transaction_item_special_status_enabled, multi_account_payment_enabled)",
            ],
            method: "select",
          },
          { args: ["user_id", "user-1"], method: "eq" },
          { args: ["status", "active"], method: "eq" },
          { args: ["ledger.is_archived", false], method: "eq" },
          { args: ["ledger.setup_status", "completed"], method: "eq" },
          {
            args: ["joined_at", { ascending: true, nullsFirst: false }],
            method: "order",
          },
          { args: ["created_at", { ascending: true }], method: "order" },
          { args: ["ledger_id", { ascending: true }], method: "order" },
        ],
        table: "ledger_member",
      },
    ]);
  });

  it("数据库配色值异常时记录日志并回退默认值", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        {
          data: [
            {
              current_ledger_id: null,
              transaction_color_scheme: "invalid",
            },
          ],
        },
        { data: [] },
      ],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).resolves.toEqual({
      pickerPreferences: defaultPickerPreferences,
      currentLedger: null,
      email: "test@example.com",
      ledgers: [],
      transactionColorScheme: "expense_green_income_red",
      userId: "user-1",
    });
    expect(mocks.createDependencies).toHaveBeenCalledOnce();
    expect(mocks.logger.warn).toHaveBeenCalledWith(
      "[ledger] invalid transaction color scheme in current user context",
      { userId: "user-1" },
    );
  });

  it("优先使用 app_user 中保存的当前账本", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: [{ current_ledger_id: "ledger-1" }] },
        {
          data: [
            {
              role: "admin",
              ledger: {
                base_currency: "USD",
                id: "ledger-2",
                name: "家庭账本",
              },
            },
            {
              role: "owner",
              ledger: {
                base_currency: "JPY",
                id: "ledger-1",
                name: "备用账本",
              },
            },
          ],
        },
      ],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).resolves.toEqual({
      pickerPreferences: defaultPickerPreferences,
      currentLedger: {
        baseCurrency: "JPY",
        currentUserId: "user-1",
        currentUserRole: "owner",
        id: "ledger-1",
        name: "备用账本",
      },
      email: "test@example.com",
      ledgers: [
        {
          baseCurrency: "USD",
          currentUserId: "user-1",
          currentUserRole: "admin",
          id: "ledger-2",
          name: "家庭账本",
        },
        {
          baseCurrency: "JPY",
          currentUserId: "user-1",
          currentUserRole: "owner",
          id: "ledger-1",
          name: "备用账本",
        },
      ],
      userId: "user-1",
    });

    expect(supabase.queries[1]).toMatchObject({
      calls: [
        {
          args: [
            "ledger_id, role, ledger!inner(id, name, base_currency, transaction_item_special_status_enabled, multi_account_payment_enabled)",
          ],
          method: "select",
        },
        { args: ["user_id", "user-1"], method: "eq" },
        { args: ["status", "active"], method: "eq" },
        { args: ["ledger.is_archived", false], method: "eq" },
        { args: ["ledger.setup_status", "completed"], method: "eq" },
        {
          args: ["joined_at", { ascending: true, nullsFirst: false }],
          method: "order",
        },
        { args: ["created_at", { ascending: true }], method: "order" },
        { args: ["ledger_id", { ascending: true }], method: "order" },
      ],
      table: "ledger_member",
    });
    expect(supabase.queries).toHaveLength(2);
  });

  it("保存的当前账本失效时回退到第一个 active 账本", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: [{ current_ledger_id: "ledger-x" }] },
        {
          data: [
            {
              role: "member",
              ledger: {
                base_currency: "USD",
                id: "ledger-2",
                name: "家庭账本",
              },
            },
            {
              role: "admin",
              ledger: {
                base_currency: "JPY",
                id: "ledger-1",
                name: "备用账本",
              },
            },
          ],
        },
      ],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).resolves.toEqual(
      expect.objectContaining({
        currentLedger: {
          baseCurrency: "USD",
          currentUserId: "user-1",
          currentUserRole: "member",
          id: "ledger-2",
          name: "家庭账本",
        },
      }),
    );
  });

  it("未知角色时回退为用户角色", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: [{ current_ledger_id: null }] },
        {
          data: [
            {
              role: "unknown",
              ledger: {
                base_currency: "JPY",
                id: "ledger-1",
                name: "家庭账本",
              },
            },
          ],
        },
      ],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).resolves.toEqual(
      expect.objectContaining({
        currentLedger: expect.objectContaining({
          currentUserId: "user-1",
          currentUserRole: "member",
        }),
        ledgers: [
          expect.objectContaining({
            currentUserId: "user-1",
            currentUserRole: "member",
          }),
        ],
      }),
    );
  });

  it.each([
    {
      message: "profile missing",
      queryResponses: [{ error: { message: "profile missing" } }],
      log: "[ledger] failed to read current app user",
      safeMessage: currentLedgerLoadErrorMessages.ledgerLoadFailed,
    },
    {
      message: "db down",
      queryResponses: [
        { data: [{ current_ledger_id: null }] },
        { error: { message: "db down" } },
      ],
      log: "[ledger] failed to read current ledger members",
      safeMessage: currentLedgerLoadErrorMessages.memberLoadFailed,
    },
  ])(
    "上下文查询失败时记录原始错误并抛出安全错误",
    async ({ message, queryResponses, log, safeMessage }) => {
      const supabase = createSupabaseMock({ queryResponses });
      mocks.createClient.mockResolvedValue(supabase.client);

      await expect(getCurrentLedgerContext()).rejects.toThrow(safeMessage);
      expect(mocks.logger.error).toHaveBeenCalledWith(log, {
        message,
        userId: "user-1",
      });
    },
  );
});

describe("getCurrentLedgerOrRedirect", () => {
  it("有当前账本时返回当前账本", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: [{ current_ledger_id: "ledger-1" }] },
        {
          data: [
            {
              role: "owner",
              ledger: {
                base_currency: "JPY",
                id: "ledger-1",
                name: "家庭账本",
              },
            },
          ],
        },
      ],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerOrRedirect()).resolves.toEqual({
      baseCurrency: "JPY",
      currentUserId: "user-1",
      currentUserRole: "owner",
      id: "ledger-1",
      name: "家庭账本",
    });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("没有当前账本时跳转到首页无账本状态", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [{ data: [{ current_ledger_id: null }] }, { data: [] }],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerOrRedirect()).rejects.toThrow(
      `redirect:${routePaths.dashboard}`,
    );
    expect(mocks.redirect).toHaveBeenCalledWith(routePaths.dashboard);
  });
});
