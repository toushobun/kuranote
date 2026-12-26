// @vitest-environment node

import { OpenAPIHono } from "@hono/zod-openapi";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { activityLogRouter } from "internal/activityLog/router";
import type { AppEnv } from "internal/appEnv";
import type { RequestContainer } from "internal/container";
import { NotFoundError } from "internal/shared/errors/appError";
import {
  errorHandlingMiddleware,
  openApiValidationErrorHook,
} from "internal/shared/http/errorResponse";

const mocks = vi.hoisted(() => ({ revalidateActivityUndo: vi.fn() }));

vi.mock("internal/activityLog/adapter/next/revalidate", () => ({
  revalidateActivityUndo: mocks.revalidateActivityUndo,
}));

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const activityId = "00000000-0000-4000-8000-000000000701";
const page = {
  activities: [],
  members: {},
  names: { accounts: {}, categories: {}, merchants: {} },
  nextCursor: null,
};

function createApp() {
  const service = {
    listActivities: vi.fn().mockResolvedValue(page),
    listDayCounts: vi.fn().mockResolvedValue([{ count: 3, day: "2026-12-23" }]),
    undo: vi.fn().mockResolvedValue({ skipped: 0, undone: 1 }),
  };
  const createService = vi.fn().mockReturnValue(service);
  const getAccessibleLedger = vi.fn().mockResolvedValue({ id: ledgerId });
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: openApiValidationErrorHook,
  });
  app.use("*", async (c, next) => {
    c.set("container", {
      activityLog: { createService },
      ledger: { currentLedgerService: { getAccessibleLedger } },
    } as unknown as RequestContainer);
    c.set("requestDependencies", {
      auth: { email: "user@example.com", isAuthenticated: true, userId },
      logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
      requestId: "request-1",
      supabase: {} as never,
    });
    c.set("requestId", "request-1");
    await next();
  });
  app.onError(errorHandlingMiddleware);
  app.route("/ledgers", activityLogRouter);
  return { app, createService, getAccessibleLedger, service };
}

describe("activityLogRouter", () => {
  beforeEach(() => vi.clearAllMocks());

  it("列表确认账本成员资格，按游标与筛选读取", async () => {
    const { app, createService, getAccessibleLedger, service } = createApp();

    const response = await app.request(
      `/ledgers/${ledgerId}/activities?targetType=merchant&day=2026-12-23&beforeCreatedAt=2026-12-23T10:00:00.000Z&beforeId=${activityId}`,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(page);
    expect(getAccessibleLedger).toHaveBeenCalledWith({ ledgerId, userId });
    expect(createService).toHaveBeenCalledWith(ledgerId);
    expect(service.listActivities).toHaveBeenCalledWith({
      actorUserId: null,
      before: { createdAt: "2026-12-23T10:00:00.000Z", id: activityId },
      day: "2026-12-23",
      targetType: "merchant",
    });
  });

  it("读取每天的条数", async () => {
    const { app, getAccessibleLedger, service } = createApp();

    const response = await app.request(
      `/ledgers/${ledgerId}/activities/day-counts?actorUserId=${userId}`,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      dayCounts: [{ count: 3, day: "2026-12-23" }],
    });
    expect(getAccessibleLedger).toHaveBeenCalledWith({ ledgerId, userId });
    expect(service.listDayCounts).toHaveBeenCalledWith({
      actorUserId: userId,
      targetType: null,
    });
  });

  it("日期格式不对时拒绝", async () => {
    const { app } = createApp();

    const response = await app.request(
      `/ledgers/${ledgerId}/activities?day=12-23`,
    );

    expect(response.status).toBe(400);
  });

  it("游标只给一半时返回 400", async () => {
    const { app, service } = createApp();

    const response = await app.request(
      `/ledgers/${ledgerId}/activities?beforeId=${activityId}`,
    );

    expect(response.status).toBe(400);
    expect(service.listActivities).not.toHaveBeenCalled();
  });

  it("撤回后返回结果并刷新页面", async () => {
    const { app, service } = createApp();

    const response = await app.request(
      `/ledgers/${ledgerId}/activities/${activityId}/undo`,
      { headers: { origin: "http://localhost" }, method: "POST" },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ skipped: 0, undone: 1 });
    expect(service.undo).toHaveBeenCalledWith(activityId);
    expect(mocks.revalidateActivityUndo).toHaveBeenCalled();
  });

  it("不是账本成员时返回 404 且不撤回", async () => {
    const { app, getAccessibleLedger, service } = createApp();
    getAccessibleLedger.mockRejectedValue(
      new NotFoundError("ledger_invalid", "账本不存在或无权访问。"),
    );

    const response = await app.request(
      `/ledgers/${ledgerId}/activities/${activityId}/undo`,
      { headers: { origin: "http://localhost" }, method: "POST" },
    );

    expect(response.status).toBe(404);
    expect(service.undo).not.toHaveBeenCalled();
  });
});
