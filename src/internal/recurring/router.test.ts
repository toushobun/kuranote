// @vitest-environment node

import { OpenAPIHono } from "@hono/zod-openapi";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AppEnv } from "internal/appEnv";
import type { RequestContainer } from "internal/container";
import type { RecurringEntryService } from "internal/recurring";
import { recurringErrorCodes } from "internal/recurring/errors";
import { recurringRouter } from "internal/recurring/router";
import {
  errorHandlingMiddleware,
  openApiValidationErrorHook,
} from "internal/shared/http/errorResponse";

const mocks = vi.hoisted(() => ({ revalidateRecurringMutation: vi.fn() }));

vi.mock("internal/recurring/adapter/next/revalidate", () => ({
  revalidateRecurringMutation: mocks.revalidateRecurringMutation,
}));

const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const entryId = "00000000-0000-4000-8000-000000000501";
const accountId = "00000000-0000-4000-8000-000000000045";
const targetAccountId = "00000000-0000-4000-8000-000000000046";
const currentLedger = {
  baseCurrency: "JPY",
  currentUserRole: "owner" as const,
  id: ledgerId,
  name: "家庭账本",
};
const writeHeaders = {
  "content-type": "application/json",
  origin: "http://localhost",
};
const schedule = {
  dayOfMonth: 27,
  dayRule: "fixed",
  endDate: null,
  frequency: "monthly",
  holidayCountry: "jp",
  holidayShift: "next",
  month: null,
  startDate: "2026-12-01",
  weekday: null,
};
const input = {
  autoTime: "12:00",
  dueAction: "auto",
  enabled: true,
  name: null,
  schedule,
  template: {
    accountId,
    note: "信用卡还款",
    transferAmount: 50000,
    transferFeeAmount: null,
    transferTargetAccountId: targetAccountId,
    transferTargetAmount: null,
    type: "transfer",
  },
};

function createApp(overrides: Partial<RecurringEntryService> = {}) {
  const service = {
    create: vi.fn().mockResolvedValue(entryId),
    getView: vi.fn(),
    listViews: vi.fn().mockResolvedValue([]),
    markRecorded: vi.fn(),
    previewDates: vi.fn().mockReturnValue(["2026-12-28"]),
    remove: vi.fn(),
    skip: vi.fn(),
    update: vi.fn(),
    ...overrides,
  } as RecurringEntryService;
  const createService = vi.fn().mockReturnValue(service);
  const getAccessibleLedger = vi.fn().mockResolvedValue(currentLedger);
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: openApiValidationErrorHook,
  });
  app.use("*", async (c, next) => {
    c.set("container", {
      ledger: { currentLedgerService: { getAccessibleLedger } },
      recurring: { createService },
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
  app.route("/ledgers", recurringRouter);
  return { app, createService, getAccessibleLedger, service };
}

const base = `/ledgers/${ledgerId}/recurring-entries`;

describe("recurringRouter", () => {
  beforeEach(() => vi.clearAllMocks());

  it("列表按账本成员身份创建 Service 并返回规则", async () => {
    const { app, createService, getAccessibleLedger } = createApp();

    const response = await app.request(base);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ entries: [] });
    expect(getAccessibleLedger).toHaveBeenCalledWith({ ledgerId, userId });
    expect(createService).toHaveBeenCalledWith(currentLedger, userId);
  });

  it("详情不存在时返回 404", async () => {
    const { app } = createApp({ getView: vi.fn().mockResolvedValue(null) });

    const response = await app.request(`${base}/${entryId}`);

    expect(response.status).toBe(404);
    const body = await response.json();
    expect(body.error).toMatchObject({
      code: recurringErrorCodes.notFound,
      status: 404,
    });
  });

  it("新增返回 201 与 id，并刷新页面", async () => {
    const { app, service } = createApp();

    const response = await app.request(base, {
      body: JSON.stringify(input),
      headers: writeHeaders,
      method: "POST",
    });

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ id: entryId });
    expect(service.create).toHaveBeenCalledWith(input);
    expect(mocks.revalidateRecurringMutation).toHaveBeenCalled();
  });

  it("内容不合法时返回 400 且不保存", async () => {
    const { app, service } = createApp();

    const response = await app.request(base, {
      body: JSON.stringify({ ...input, dueAction: "unknown" }),
      headers: writeHeaders,
      method: "POST",
    });

    expect(response.status).toBe(400);
    expect(service.create).not.toHaveBeenCalled();
  });

  it("修改、删除、跳过传递规则 ID", async () => {
    const { app, service } = createApp();

    const update = await app.request(`${base}/${entryId}`, {
      body: JSON.stringify(input),
      headers: writeHeaders,
      method: "PUT",
    });
    const skip = await app.request(`${base}/${entryId}/skip`, {
      body: JSON.stringify({ dueDate: "2026-12-27" }),
      headers: writeHeaders,
      method: "POST",
    });
    const remove = await app.request(`${base}/${entryId}`, {
      headers: { origin: writeHeaders.origin },
      method: "DELETE",
    });

    expect([update.status, skip.status, remove.status]).toEqual([
      200, 200, 200,
    ]);
    expect(service.update).toHaveBeenCalledWith(entryId, input);
    expect(service.skip).toHaveBeenCalledWith(entryId, "2026-12-27");
    expect(service.remove).toHaveBeenCalledWith(entryId);
  });

  it("预览到期日不保存", async () => {
    const { app, service } = createApp();

    const response = await app.request(`${base}/preview-dates`, {
      body: JSON.stringify({ schedule }),
      headers: writeHeaders,
      method: "POST",
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ dates: ["2026-12-28"] });
    expect(service.previewDates).toHaveBeenCalledWith(schedule);
    expect(mocks.revalidateRecurringMutation).not.toHaveBeenCalled();
  });
});
