import { beforeEach, describe, expect, it, vi } from "vitest";

import { routePaths } from "config/paths";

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

type OrderOptions = {
  ascending?: boolean;
  nullsFirst?: boolean;
};

type QueryCall =
  | { method: "select"; args: [string] }
  | { method: "eq"; args: [string, string | boolean] }
  | { method: "in"; args: [string, string[]] }
  | { method: "order"; args: [string, OrderOptions] };

type QueryRecord = {
  table: string;
  calls: QueryCall[];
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
  const queries: QueryRecord[] = [];
  let responseIndex = 0;

  function createQuery(table: string) {
    const record: QueryRecord = { calls: [], table };
    queries.push(record);

    const query = {
      eq(column: string, value: string | boolean) {
        record.calls.push({ args: [column, value], method: "eq" });
        return query;
      },
      in(column: string, values: string[]) {
        record.calls.push({ args: [column, values], method: "in" });
        return query;
      },
      order(column: string, options: OrderOptions) {
        record.calls.push({ args: [column, options], method: "order" });
        return query;
      },
      select(columns: string) {
        record.calls.push({ args: [columns], method: "select" });
        return query;
      },
      then<TResult1 = QueryResponse, TResult2 = never>(
        onfulfilled?:
          | ((value: QueryResponse) => TResult1 | PromiseLike<TResult1>)
          | null,
        onrejected?:
          | ((reason: unknown) => TResult2 | PromiseLike<TResult2>)
          | null,
      ) {
        const response = queryResponses[responseIndex] ?? { data: [] };
        responseIndex += 1;

        return Promise.resolve(response).then(onfulfilled, onrejected);
      },
    };

    return query;
  }

  const client = {
    auth: {
      getClaims: vi.fn(async () => ({
        data: claims ? { claims } : null,
        error: claimsError,
      })),
    },
    from: vi.fn((table: string) => createQuery(table)),
  };

  return { client, queries };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createDependencies.mockImplementation(async () => {
    const supabase = await mocks.createClient();
    const { data, error } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    const auth =
      !error && typeof userId === "string" && userId.length > 0
        ? {
            email:
              typeof data.claims.email === "string" ? data.claims.email : null,
            isAuthenticated: true as const,
            userId,
          }
        : { email: null, isAuthenticated: false as const, userId: null };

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
      currentLedger: null,
      email: "test@example.com",
      ledgers: [],
      themeKey: "lavenderDream",
      transactionColorScheme: "expense_red_income_green",
      userId: "user-1",
    });

    expect(supabase.queries).toEqual([
      {
        calls: [
          {
            args: [
              "current_ledger_id, transaction_color_scheme, theme_key, merchant_picker_columns, category_picker_columns",
            ],
            method: "select",
          },
          { args: ["id", "user-1"], method: "eq" },
        ],
        table: "app_user",
      },
      {
        calls: [
          { args: ["ledger_id, role"], method: "select" },
          { args: ["user_id", "user-1"], method: "eq" },
          { args: ["status", "active"], method: "eq" },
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
            { ledger_id: "ledger-2", role: "admin" },
            { ledger_id: "ledger-1", role: "owner" },
          ],
        },
        {
          data: [
            { base_currency: "JPY", id: "ledger-1", name: "备用账本" },
            { base_currency: "USD", id: "ledger-2", name: "家庭账本" },
          ],
        },
      ],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).resolves.toEqual({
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

    expect(supabase.queries[1]).toEqual({
      calls: [
        { args: ["ledger_id, role"], method: "select" },
        { args: ["user_id", "user-1"], method: "eq" },
        { args: ["status", "active"], method: "eq" },
        {
          args: ["joined_at", { ascending: true, nullsFirst: false }],
          method: "order",
        },
        { args: ["created_at", { ascending: true }], method: "order" },
        { args: ["ledger_id", { ascending: true }], method: "order" },
      ],
      table: "ledger_member",
    });
    expect(supabase.queries[2]).toEqual({
      calls: [
        {
          args: [
            "id, name, base_currency, transaction_item_special_status_enabled, multi_account_payment_enabled",
          ],
          method: "select",
        },
        { args: ["id", ["ledger-2", "ledger-1"]], method: "in" },
        { args: ["is_archived", false], method: "eq" },
        { args: ["setup_status", "completed"], method: "eq" },
      ],
      table: "ledger",
    });
    expect(supabase.queries).toHaveLength(3);
  });

  it("保存的当前账本失效时回退到第一个 active 账本", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: [{ current_ledger_id: "ledger-x" }] },
        {
          data: [
            { ledger_id: "ledger-2", role: "member" },
            { ledger_id: "ledger-1", role: "admin" },
          ],
        },
        {
          data: [
            { base_currency: "JPY", id: "ledger-1", name: "备用账本" },
            { base_currency: "USD", id: "ledger-2", name: "家庭账本" },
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
        { data: [{ ledger_id: "ledger-1", role: "unknown" }] },
        {
          data: [{ base_currency: "JPY", id: "ledger-1", name: "家庭账本" }],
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

  it("读取 app_user 失败时抛出可定位错误", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const supabase = createSupabaseMock({
      queryResponses: [{ error: { message: "profile missing" } }],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).rejects.toThrow(
      "Failed to load current app user: profile missing",
    );
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to load current app user.",
      expect.objectContaining({ message: "profile missing" }),
    );

    consoleError.mockRestore();
  });

  it("读取成员关系失败时抛出可定位错误", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: [{ current_ledger_id: null }] },
        { error: { message: "db down" } },
      ],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).rejects.toThrow(
      "Failed to load current ledger members: db down",
    );
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to load current ledger members.",
      expect.objectContaining({ message: "db down" }),
    );

    consoleError.mockRestore();
  });

  it("读取账本失败时抛出可定位错误", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: [{ current_ledger_id: null }] },
        { data: [{ ledger_id: "ledger-1", role: "owner" }] },
        { error: { message: "relation missing" } },
      ],
    });
    mocks.createClient.mockResolvedValue(supabase.client);

    await expect(getCurrentLedgerContext()).rejects.toThrow(
      "Failed to load current ledgers: relation missing",
    );
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to load current ledgers.",
      expect.objectContaining({ message: "relation missing" }),
    );

    consoleError.mockRestore();
  });
});

describe("getCurrentLedgerOrRedirect", () => {
  it("有当前账本时返回当前账本", async () => {
    const supabase = createSupabaseMock({
      queryResponses: [
        { data: [{ current_ledger_id: "ledger-1" }] },
        { data: [{ ledger_id: "ledger-1", role: "owner" }] },
        {
          data: [{ base_currency: "JPY", id: "ledger-1", name: "家庭账本" }],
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
