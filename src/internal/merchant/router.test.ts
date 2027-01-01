// @vitest-environment node

import { OpenAPIHono } from "@hono/zod-openapi";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from "next/cache";

import { routePaths } from "config/paths";
import type { AppEnv } from "internal/appEnv";
import type { RequestContainer } from "internal/container";
import {
  merchantErrorCodes,
  merchantErrorMessages,
} from "internal/merchant/errors";
import { merchantRouter } from "internal/merchant/router";
import type { MerchantPresetService } from "internal/merchant/service/merchantPresetService";
import type { MerchantService } from "internal/merchant/service/merchantService";
import type { RequestDependencies } from "internal/shared/context/requestDependencies";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "internal/shared/errors/appError";
import {
  errorHandlingMiddleware,
  openApiValidationErrorHook,
} from "internal/shared/http/errorResponse";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const merchantId = "00000000-0000-4000-8000-000000001001";
const authenticated: RequestDependencies["auth"] = {
  email: "user@example.com",
  isAuthenticated: true,
  userId,
};
const writeHeaders = {
  "content-type": "application/json",
  origin: "https://kuranote.example",
};

function createService(
  overrides: Partial<MerchantService> = {},
): MerchantService {
  return {
    archiveMerchant: vi.fn(),
    archiveMerchants: vi.fn(),
    archiveTag: vi.fn(),
    assertCanManage: vi.fn(),
    createMerchant: vi.fn(),
    createTag: vi.fn(),
    findSummariesByIds: vi.fn().mockResolvedValue([]),
    fetchMerchantIcon: vi.fn(),
    downloadAvatarImage: vi.fn(),
    uploadAvatarImage: vi.fn(),
    getMerchant: vi.fn(),
    getMerchantProfile: vi.fn(),
    list: vi.fn().mockResolvedValue({
      canManageMerchants: true,
      merchants: [],
      selectedTag: null,
      tags: [],
    }),
    listActiveOptions: vi.fn().mockResolvedValue([]),
    listActiveOptionsWithTags: vi.fn(),
    listMergeOptions: vi.fn(),
    listTags: vi.fn().mockResolvedValue([]),
    mergeMerchants: vi.fn(),
    reorder: vi.fn(),
    reorderTags: vi.fn(),
    updateMerchant: vi.fn(),
    updateTag: vi.fn(),
    ...overrides,
  };
}

function createPresetService(
  overrides: Partial<MerchantPresetService> = {},
): MerchantPresetService {
  return {
    load: vi.fn(),
    add: vi.fn(),
    addByKey: vi.fn(),
    addByName: vi.fn(),
    loadMergeOptions: vi.fn(),
    matchByName: vi.fn().mockResolvedValue({ exists: false, preset: null }),
    mergeIntoPreset: vi.fn(),
    ...overrides,
  };
}

function createApp(
  service: MerchantService,
  auth: RequestDependencies["auth"] = authenticated,
  presetService: MerchantPresetService = createPresetService(),
) {
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: openApiValidationErrorHook,
  });
  app.use("*", async (c, next) => {
    c.set("container", {
      exchangeRate: {} as RequestContainer["exchangeRate"],
      account: {} as RequestContainer["account"],
      auth: {} as RequestContainer["auth"],
      category: {} as RequestContainer["category"],
      apiToken: {} as RequestContainer["apiToken"],
      activityLog: {} as RequestContainer["activityLog"],
      recurring: {} as RequestContainer["recurring"],
      dataImport: {} as RequestContainer["dataImport"],
      dataExport: {} as RequestContainer["dataExport"],
      ledger: {} as RequestContainer["ledger"],
      merchant: {
        service,
        presetService,
      },
      statistics: {} as RequestContainer["statistics"],
      transaction: {} as RequestContainer["transaction"],
      user: {} as RequestContainer["user"],
    });
    c.set("requestId", "request-1");
    c.set("requestDependencies", {
      auth,
      logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
      requestId: "request-1",
      supabase: {} as never,
    });
    await next();
  });
  app.onError(errorHandlingMiddleware);
  app.route("/ledgers", merchantRouter);
  return app;
}

describe("merchant router", () => {
  beforeEach(() => vi.clearAllMocks());

  it("旧实时图标代理入口已废弃", async () => {
    const response = await createApp(createService()).request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants/icon?websiteUrl=https%3A%2F%2Fexample.com`,
    );

    expect(response.status).toBe(404);
  });

  it("读取商家列表返回 200 且不传递 SSR 账本名称", async () => {
    const list = vi.fn().mockResolvedValue({
      canManageMerchants: true,
      merchants: [],
    });
    const app = createApp(createService({ list }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants?q=LIFE`,
    );

    expect(response.status).toBe(200);
    expect(list).toHaveBeenCalledWith({ keyword: "LIFE", ledgerId });
    expect(await response.json()).toEqual({
      canManageMerchants: true,
      merchants: [],
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("读取商家选项返回 200 且不触发缓存失效", async () => {
    const listActiveOptions = vi
      .fn()
      .mockResolvedValue([{ icon_url: null, id: merchantId, name: "LIFE" }]);
    const app = createApp(createService({ listActiveOptions }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants/options`,
    );

    expect(response.status).toBe(200);
    expect(listActiveOptions).toHaveBeenCalledWith({ ledgerId });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("创建商家成功返回 201 并刷新商家页面", async () => {
    const createMerchant = vi.fn();
    const app = createApp(createService({ createMerchant }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants`,
      {
        body: JSON.stringify({
          name: " LIFE ",
          note: null,
          siteUrl: "https://example.com",
        }),
        headers: writeHeaders,
        method: "POST",
      },
    );

    expect(response.status).toBe(201);
    expect(createMerchant).toHaveBeenCalledWith({
      ledgerId,
      name: "LIFE",
      note: null,
      siteUrl: "https://example.com",
      tagIds: [],
      addedAliases: [],
      preferredAlias: null,
    });
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.merchants);
  });

  it("创建商家时可一起传别名与显示名，别名与正式名相同时返回 400", async () => {
    const createMerchant = vi.fn();
    const app = createApp(createService({ createMerchant }));
    const request = (aliases: string[], preferredAlias: string | null) =>
      app.request(`https://kuranote.example/ledgers/${ledgerId}/merchants`, {
        body: JSON.stringify({
          name: "LIFE",
          note: null,
          siteUrl: null,
          addedAliases: aliases,
          preferredAlias,
        }),
        headers: writeHeaders,
        method: "POST",
      });

    expect((await request(["来福"], "来福")).status).toBe(201);
    expect(createMerchant).toHaveBeenCalledWith(
      expect.objectContaining({
        addedAliases: ["来福"],
        preferredAlias: "来福",
      }),
    );

    createMerchant.mockClear();
    expect((await request(["life"], null)).status).toBe(400);
    expect(createMerchant).not.toHaveBeenCalled();
  });

  it("创建商家参数不合法时返回 400 且不调用 Service 或缓存失效", async () => {
    const createMerchant = vi.fn();
    const app = createApp(createService({ createMerchant }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants`,
      {
        body: JSON.stringify({
          name: "",
          note: null,
          siteUrl: null,
        }),
        headers: writeHeaders,
        method: "POST",
      },
    );

    expect(response.status).toBe(400);
    expect(createMerchant).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("更新商家时传递路径 ID 并在成功后刷新", async () => {
    const updateMerchant = vi.fn();
    const app = createApp(createService({ updateMerchant }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants/${merchantId}`,
      {
        body: JSON.stringify({
          name: "ライフ",
          note: null,
          siteUrl: null,
          addedAliases: ["来福"],
          archivedAliasIds: [],
          preferredAlias: "来福",
        }),
        headers: writeHeaders,
        method: "PATCH",
      },
    );

    expect(response.status).toBe(200);
    expect(updateMerchant).toHaveBeenCalledWith({
      ledgerId,
      merchantId,
      name: "ライフ",
      note: null,
      siteUrl: null,
      tagIds: [],
      addedAliases: ["来福"],
      archivedAliasIds: [],
      preferredAlias: "来福",
    });
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.merchants);
  });

  it("已有别名冲突时更新商家返回安全的 409 且不刷新缓存", async () => {
    const updateMerchant = vi
      .fn()
      .mockRejectedValue(
        new ConflictError(
          merchantErrorCodes.aliasDuplicate,
          merchantErrorMessages[merchantErrorCodes.aliasDuplicate],
        ),
      );
    const app = createApp(createService({ updateMerchant }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants/${merchantId}`,
      {
        body: JSON.stringify({
          name: "LIFE",
          note: null,
          siteUrl: null,
          addedAliases: ["来福"],
          archivedAliasIds: [],
          preferredAlias: "来福",
        }),
        headers: writeHeaders,
        method: "PATCH",
      },
    );

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: {
        code: merchantErrorCodes.aliasDuplicate,
        message: merchantErrorMessages[merchantErrorCodes.aliasDuplicate],
        requestId: "request-1",
        status: 409,
      },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("跨来源写请求返回 403 且不调用 Service 或缓存失效", async () => {
    const createMerchant = vi.fn();
    const app = createApp(createService({ createMerchant }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants`,
      {
        body: JSON.stringify({
          name: "LIFE",
          note: null,
          siteUrl: null,
        }),
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example",
        },
        method: "POST",
      },
    );

    expect(response.status).toBe(403);
    expect(createMerchant).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("Service 失败时返回统一错误且不触发缓存失效", async () => {
    const archiveMerchant = vi
      .fn()
      .mockRejectedValue(new AuthorizationError("permission_denied", "无权限"));
    const app = createApp(createService({ archiveMerchant }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants/${merchantId}`,
      { headers: { origin: "https://kuranote.example" }, method: "DELETE" },
    );

    expect(response.status).toBe(403);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("商家不存在时真实入口返回统一 404", async () => {
    const updateMerchant = vi
      .fn()
      .mockRejectedValue(
        new NotFoundError(
          "merchant_invalid",
          merchantErrorMessages[merchantErrorCodes.merchantInvalid],
        ),
      );
    const app = createApp(createService({ updateMerchant }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants/${merchantId}`,
      {
        body: JSON.stringify({
          name: "LIFE",
          note: null,
          siteUrl: null,
          addedAliases: [],
          archivedAliasIds: [],
          preferredAlias: null,
        }),
        headers: writeHeaders,
        method: "PATCH",
      },
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: {
        code: "merchant_invalid",
        message: merchantErrorMessages[merchantErrorCodes.merchantInvalid],
        requestId: "request-1",
        status: 404,
      },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("商家状态竞争时真实入口返回统一 409", async () => {
    const archiveMerchant = vi
      .fn()
      .mockRejectedValue(
        new ConflictError(
          "merchant_operation_failed",
          "商家操作失败，请重试。",
        ),
      );
    const app = createApp(createService({ archiveMerchant }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants/${merchantId}`,
      { headers: { origin: "https://kuranote.example" }, method: "DELETE" },
    );

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: {
        code: "merchant_operation_failed",
        message: "商家操作失败，请重试。",
        requestId: "request-1",
        status: 409,
      },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("未登录读取时返回 401", async () => {
    const list = vi.fn();
    const app = createApp(createService({ list }), {
      email: null,
      isAuthenticated: false,
      userId: null,
    });

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants`,
    );

    expect(response.status).toBe(401);
    expect(list).not.toHaveBeenCalled();
  });
});

describe("merchantRouter 批量删除", () => {
  beforeEach(() => vi.clearAllMocks());

  it("去重后批量归档，返回删除与跳过的数量", async () => {
    const archiveMerchants = vi
      .fn()
      .mockResolvedValue({ deletedCount: 1, skippedCount: 0 });
    const app = createApp(createService({ archiveMerchants }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants/batch-delete`,
      {
        body: JSON.stringify({ merchantIds: [merchantId, merchantId] }),
        headers: writeHeaders,
        method: "POST",
      },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      deletedCount: 1,
      skippedCount: 0,
    });
    expect(archiveMerchants).toHaveBeenCalledWith({
      ledgerId,
      merchantIds: [merchantId],
    });
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.merchants);
  });

  it("id 列表为空时返回 400", async () => {
    const archiveMerchants = vi.fn();
    const app = createApp(createService({ archiveMerchants }));

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchants/batch-delete`,
      {
        body: JSON.stringify({ merchantIds: [] }),
        headers: writeHeaders,
        method: "POST",
      },
    );

    expect(response.status).toBe(400);
    expect(archiveMerchants).not.toHaveBeenCalled();
  });

  it("检查商家名称返回 200，不触发缓存失效", async () => {
    const preset = {
      aliases: ["罗森", "LAWSON"],
      iconUrl: null,
      key: "lawson",
      name: "ローソン",
      tagNames: ["便利店"],
      websiteUrl: "https://www.lawson.co.jp/",
    };
    const matchByName = vi.fn().mockResolvedValue({ exists: false, preset });
    const app = createApp(
      createService(),
      authenticated,
      createPresetService({ matchByName }),
    );

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchant-presets/match?name=%E7%BD%97%E6%A3%AE`,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ exists: false, preset });
    expect(matchByName).toHaveBeenCalledWith(ledgerId, "罗森");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("查找预设商家时名称为空返回 400", async () => {
    const matchByName = vi.fn();
    const app = createApp(
      createService(),
      authenticated,
      createPresetService({ matchByName }),
    );

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchant-presets/match?name=%20`,
    );

    expect(response.status).toBe(400);
    expect(matchByName).not.toHaveBeenCalled();
  });

  it("按预设新增商家返回 201 与商家 ID，并刷新商家页面", async () => {
    const addByKey = vi.fn().mockResolvedValue(merchantId);
    const app = createApp(
      createService(),
      authenticated,
      createPresetService({ addByKey }),
    );

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchant-presets/lawson`,
      { headers: writeHeaders, method: "POST" },
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ merchantId });
    expect(addByKey).toHaveBeenCalledWith(ledgerId, "lawson");
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.merchants);
  });

  it("预设 key 格式不对时返回 400", async () => {
    const addByKey = vi.fn();
    const app = createApp(
      createService(),
      authenticated,
      createPresetService({ addByKey }),
    );

    const response = await app.request(
      `https://kuranote.example/ledgers/${ledgerId}/merchant-presets/Lawson-JP`,
      { headers: writeHeaders, method: "POST" },
    );

    expect(response.status).toBe(400);
    expect(addByKey).not.toHaveBeenCalled();
  });
});
