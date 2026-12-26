// @vitest-environment node

import { OpenAPIHono } from "@hono/zod-openapi";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from "next/cache";

import { routePaths } from "config/paths";
import type { AppEnv } from "internal/appEnv";
import type { RequestContainer } from "internal/container";
import type { RequestDependencies } from "internal/shared/context/requestDependencies";
import { AuthorizationError } from "internal/shared/errors/appError";
import { errorHandlingMiddleware } from "internal/shared/http/errorResponse";
import { userRouter } from "internal/user/router";

const userId = "00000000-0000-4000-8000-000000000031";
const profile = {
  avatarUrl: "https://example.com/avatar.png",
  displayName: "淞文",
  email: "user@example.com",
  id: userId,
  status: "active" as const,
  themeKey: "amberWarmth" as const,
  transactionColorScheme: "expense_green_income_red" as const,
  merchantPickerColumns: 4 as const,
  categoryPickerColumns: 4 as const,
  accountPickerColumns: 4 as const,
};
const authenticated: RequestDependencies["auth"] = {
  email: "user@example.com",
  isAuthenticated: true,
  userId,
};
const sameOriginHeaders = {
  "content-type": "application/json",
  origin: "https://kuranote.example",
};

function createContainer(
  overrides: Partial<RequestContainer["user"]["service"]> = {},
  memoOverrides: Partial<RequestContainer["user"]["temporaryMemoService"]> = {},
): RequestContainer {
  return {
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
    merchant: {} as RequestContainer["merchant"],
    statistics: {} as RequestContainer["statistics"],
    transaction: {} as RequestContainer["transaction"],
    user: {
      service: {
        getCurrentProfile: vi.fn(),
        getOwnEntryTimeSpan: vi.fn(),
        listCurrentLedgerDisplayNames: vi.fn(),
        syncDisplayName: vi.fn(),
        updateCurrentAvatar: vi.fn(),
        updateCurrentDisplayName: vi.fn(),
        updateCurrentProfile: vi.fn(),
        ...overrides,
      },
      temporaryMemoService: {
        confirmFileUpload: vi.fn(),
        deleteFile: vi.fn(),
        getFileDownloadUrl: vi.fn(),
        getView: vi.fn(),
        requestFileUpload: vi.fn(),
        saveContent: vi.fn(),
        ...memoOverrides,
      },
    },
  };
}

function createApp(
  container: RequestContainer,
  auth: RequestDependencies["auth"] = authenticated,
) {
  const app = new OpenAPIHono<AppEnv>();
  app.use("*", async (c, next) => {
    c.set("container", container);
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
  app.route("/users", userRouter);
  return app;
}

describe("user router", () => {
  beforeEach(() => vi.clearAllMocks());

  it("读取当前用户资料时返回 200 且不触发缓存失效", async () => {
    const getCurrentProfile = vi.fn().mockResolvedValue(profile);
    const app = createApp(createContainer({ getCurrentProfile }));

    const response = await app.request("https://kuranote.example/users/me");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(profile);
    expect(getCurrentProfile).toHaveBeenCalledOnce();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("未登录读取用户资料时返回 401 且不调用 Service", async () => {
    const getCurrentProfile = vi.fn();
    const app = createApp(createContainer({ getCurrentProfile }), {
      email: null,
      isAuthenticated: false,
      userId: null,
    });

    const response = await app.request("https://kuranote.example/users/me");

    expect(response.status).toBe(401);
    expect(getCurrentProfile).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("更新用户资料时传递规范化参数并刷新相关页面", async () => {
    const updateCurrentProfile = vi.fn().mockResolvedValue({
      ...profile,
      displayName: "新昵称",
    });
    const app = createApp(createContainer({ updateCurrentProfile }));

    const response = await app.request("https://kuranote.example/users/me", {
      body: JSON.stringify({ displayName: "  新昵称  " }),
      headers: sameOriginHeaders,
      method: "PATCH",
    });

    expect(response.status).toBe(200);
    expect(updateCurrentProfile).toHaveBeenCalledWith({
      displayName: "新昵称",
    });
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.dashboard);
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.settings);
    expect(revalidatePath).toHaveBeenCalledWith(
      "/ledgers/[ledgerId]/settings",
      "page",
    );
  });

  it("更新问候语设置时同时刷新 App 偏好设置页", async () => {
    const updateCurrentProfile = vi.fn().mockResolvedValue({
      ...profile,
      homeGreetingEnabled: false,
      homeGreetingHolidayCountries: ["JP"],
    });
    const app = createApp(createContainer({ updateCurrentProfile }));

    const response = await app.request("https://kuranote.example/users/me", {
      body: JSON.stringify({
        homeGreetingEnabled: false,
        homeGreetingHolidayCountries: ["JP"],
      }),
      headers: sameOriginHeaders,
      method: "PATCH",
    });

    expect(response.status).toBe(200);
    expect(updateCurrentProfile).toHaveBeenCalledWith({
      homeGreetingEnabled: false,
      homeGreetingHolidayCountries: ["JP"],
    });
    expect(revalidatePath).toHaveBeenCalledWith(routePaths.settingsPreferences);
  });

  it("更新请求没有字段时返回 400 且不调用 Service 或缓存失效", async () => {
    const updateCurrentProfile = vi.fn();
    const app = createApp(createContainer({ updateCurrentProfile }));

    const response = await app.request("https://kuranote.example/users/me", {
      body: JSON.stringify({}),
      headers: sameOriginHeaders,
      method: "PATCH",
    });

    expect(response.status).toBe(400);
    expect(updateCurrentProfile).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("更新收支配色方案时返回新用户资料", async () => {
    const updatedProfile = {
      ...profile,
      transactionColorScheme: "expense_red_income_green" as const,
    };
    const updateCurrentProfile = vi.fn().mockResolvedValue(updatedProfile);
    const app = createApp(createContainer({ updateCurrentProfile }));

    const response = await app.request("https://kuranote.example/users/me", {
      body: JSON.stringify({
        transactionColorScheme: "expense_red_income_green",
      }),
      headers: sameOriginHeaders,
      method: "PATCH",
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(updatedProfile);
    expect(updateCurrentProfile).toHaveBeenCalledWith({
      transactionColorScheme: "expense_red_income_green",
    });
  });

  it("非法收支配色方案返回 400 且不调用 Service", async () => {
    const updateCurrentProfile = vi.fn();
    const app = createApp(createContainer({ updateCurrentProfile }));

    const response = await app.request("https://kuranote.example/users/me", {
      body: JSON.stringify({ transactionColorScheme: "invalid" }),
      headers: sameOriginHeaders,
      method: "PATCH",
    });

    expect(response.status).toBe(400);
    expect(updateCurrentProfile).not.toHaveBeenCalled();
  });

  it("更新主题时返回新用户资料", async () => {
    const updatedProfile = { ...profile, themeKey: "flameRed" as const };
    const updateCurrentProfile = vi.fn().mockResolvedValue(updatedProfile);
    const app = createApp(createContainer({ updateCurrentProfile }));

    const response = await app.request("https://kuranote.example/users/me", {
      body: JSON.stringify({ themeKey: "flameRed" }),
      headers: sameOriginHeaders,
      method: "PATCH",
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(updatedProfile);
    expect(updateCurrentProfile).toHaveBeenCalledWith({ themeKey: "flameRed" });
  });

  it("非法主题返回 400 且不调用 Service", async () => {
    const updateCurrentProfile = vi.fn();
    const app = createApp(createContainer({ updateCurrentProfile }));

    const response = await app.request("https://kuranote.example/users/me", {
      body: JSON.stringify({ themeKey: "flame_red" }),
      headers: sameOriginHeaders,
      method: "PATCH",
    });

    expect(response.status).toBe(400);
    expect(updateCurrentProfile).not.toHaveBeenCalled();
  });

  it("更新失败时返回应用错误且不触发缓存失效", async () => {
    const updateCurrentProfile = vi
      .fn()
      .mockRejectedValue(new AuthorizationError("user_inactive", "已停用"));
    const app = createApp(createContainer({ updateCurrentProfile }));

    const response = await app.request("https://kuranote.example/users/me", {
      body: JSON.stringify({ displayName: "新昵称" }),
      headers: sameOriginHeaders,
      method: "PATCH",
    });

    expect(response.status).toBe(403);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  describe("临时备忘录", () => {
    const memoUrl = "https://kuranote.example/users/me/temporary-memo";
    const fileId = "11111111-1111-4111-8111-111111111111";

    it("保存文字时返回 200 与保存后的内容", async () => {
      const saveContent = vi.fn().mockResolvedValue({ content: "备忘" });
      const app = createApp(createContainer({}, { saveContent }));

      const response = await app.request(memoUrl, {
        body: JSON.stringify({ content: "备忘" }),
        headers: sameOriginHeaders,
        method: "PUT",
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ content: "备忘" });
      expect(saveContent).toHaveBeenCalledWith("备忘");
    });

    it("文字超过商家备注上限时返回 400 且不调用 Service", async () => {
      const saveContent = vi.fn();
      const app = createApp(createContainer({}, { saveContent }));

      const response = await app.request(memoUrl, {
        body: JSON.stringify({ content: "x".repeat(1001) }),
        headers: sameOriginHeaders,
        method: "PUT",
      });

      expect(response.status).toBe(400);
      expect(saveContent).not.toHaveBeenCalled();
    });

    it("申请上传时校验文件类型与大小", async () => {
      const requestFileUpload = vi
        .fn()
        .mockResolvedValue({ fileId, path: `${userId}/${fileId}`, token: "t" });
      const app = createApp(createContainer({}, { requestFileUpload }));
      const request = (body: object) =>
        app.request(`${memoUrl}/files/upload-requests`, {
          body: JSON.stringify(body),
          headers: sameOriginHeaders,
          method: "POST",
        });

      const ok = await request({
        byteSize: 50 * 1024 * 1024,
        contentType: "application/zip",
        fileName: " 资料.zip ",
      });
      expect(ok.status).toBe(201);
      expect(requestFileUpload).toHaveBeenCalledWith({
        byteSize: 50 * 1024 * 1024,
        contentType: "application/zip",
        fileName: "资料.zip",
      });

      const tooLarge = await request({
        byteSize: 50 * 1024 * 1024 + 1,
        contentType: "application/zip",
        fileName: "a.zip",
      });
      const pdf = await request({
        byteSize: 1,
        contentType: "application/pdf",
        fileName: "a.pdf",
      });
      expect(tooLarge.status).toBe(400);
      expect(pdf.status).toBe(400);
      expect(requestFileUpload).toHaveBeenCalledOnce();
    });

    it("确认、删除、下载文件时把文件 ID 交给 Service", async () => {
      const file = {
        byteSize: 1,
        contentType: "image/png",
        createdAt: "2026-12-16T00:00:00Z",
        fileName: "a.png",
        id: fileId,
      };
      const confirmFileUpload = vi.fn().mockResolvedValue(file);
      const deleteFile = vi.fn().mockResolvedValue(undefined);
      const getFileDownloadUrl = vi
        .fn()
        .mockResolvedValue("https://storage.example/signed");
      const app = createApp(
        createContainer(
          {},
          { confirmFileUpload, deleteFile, getFileDownloadUrl },
        ),
      );

      const confirmed = await app.request(
        `${memoUrl}/files/${fileId}/confirm`,
        { headers: sameOriginHeaders, method: "POST" },
      );
      const deleted = await app.request(`${memoUrl}/files/${fileId}`, {
        headers: sameOriginHeaders,
        method: "DELETE",
      });
      const download = await app.request(`${memoUrl}/files/${fileId}/download`);

      expect(confirmed.status).toBe(200);
      expect(await confirmed.json()).toEqual(file);
      expect(deleted.status).toBe(200);
      expect(download.status).toBe(200);
      expect(await download.json()).toEqual({
        url: "https://storage.example/signed",
      });
      expect(confirmFileUpload).toHaveBeenCalledWith(fileId);
      expect(deleteFile).toHaveBeenCalledWith(fileId);
      expect(getFileDownloadUrl).toHaveBeenCalledWith(fileId);
    });

    it("未登录时返回 401 且不调用 Service", async () => {
      const saveContent = vi.fn();
      const app = createApp(createContainer({}, { saveContent }), {
        email: null,
        isAuthenticated: false,
        userId: null,
      });

      const response = await app.request(memoUrl, {
        body: JSON.stringify({ content: "备忘" }),
        headers: sameOriginHeaders,
        method: "PUT",
      });

      expect(response.status).toBe(401);
      expect(saveContent).not.toHaveBeenCalled();
    });
  });
});
