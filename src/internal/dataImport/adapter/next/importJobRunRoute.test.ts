// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  after: vi.fn(),
  createImportJobService: vi.fn(),
  createServerRequestDependencies: vi.fn(),
  getClaims: vi.fn(),
  getCurrentLedgerContext: vi.fn(),
  loggerError: vi.fn(),
  runJob: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: mocks.after }));
vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  getCurrentLedgerContext: mocks.getCurrentLedgerContext,
}));
vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createServerRequestDependencies,
}));
vi.mock("internal/container", () => ({
  createRequestContainer: () => ({
    dataImport: { createImportJobService: mocks.createImportJobService },
  }),
}));

import {
  handleImportJobRunRequest,
  importJobRunBudgetMilliseconds,
} from "internal/dataImport/adapter/next/importJobRunRoute";

const origin = "https://kuranote.example";
const jobId = "00000000-0000-4000-8000-000000000071";
const ledgerId = "00000000-0000-4000-8000-000000000032";
const userId = "00000000-0000-4000-8000-000000000031";
const ledger = { id: ledgerId, name: "家庭账本" };
const runPath = `/api/import-jobs/${jobId}/run?ledgerId=${ledgerId}`;
const fetchMock = vi.fn(async () => new Response(null, { status: 202 }));

function request({
  headers = { cookie: "sb=token", origin },
  path = runPath,
}: { headers?: Record<string, string>; path?: string } = {}) {
  return new Request(`${origin}${path}`, { headers, method: "POST" });
}

/** 执行 after() 里登记的后台处理。 */
async function runAfter() {
  const [task] = mocks.after.mock.calls[0] as [() => Promise<void>];
  await task();
}

function tokenExpiresIn(milliseconds: number) {
  mocks.getClaims.mockResolvedValue({
    data: { claims: { exp: (Date.now() + milliseconds) / 1000 } },
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  mocks.getCurrentLedgerContext.mockResolvedValue({
    ledgers: [ledger],
    userId,
  });
  mocks.createServerRequestDependencies.mockResolvedValue({
    logger: { error: mocks.loggerError },
    supabase: { auth: { getClaims: mocks.getClaims } },
  });
  mocks.createImportJobService.mockReturnValue({ runJob: mocks.runJob });
  tokenExpiresIn(60 * 60 * 1000);
});

describe("handleImportJobRunRequest", () => {
  it("立即返回 202，在响应之后按时间预算执行", async () => {
    mocks.runJob.mockResolvedValue({ state: "finished" });

    const response = await handleImportJobRunRequest(request(), jobId);

    expect(response.status).toBe(202);
    expect(mocks.createImportJobService).toHaveBeenCalledWith(ledger, userId);
    expect(mocks.runJob).not.toHaveBeenCalled();
    await runAfter();
    expect(mocks.runJob).toHaveBeenCalledWith({
      deadline: expect.any(Number),
      jobId,
    });
    const { deadline } = mocks.runJob.mock.calls[0][0];
    expect(deadline - Date.now()).toBeLessThanOrEqual(
      importJobRunBudgetMilliseconds,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("还有剩余时带着 Cookie 向自身发起下一次请求接力", async () => {
    mocks.runJob.mockResolvedValue({ state: "remaining" });

    await handleImportJobRunRequest(request(), jobId);
    await runAfter();

    expect(fetchMock).toHaveBeenCalledWith(new URL(runPath, origin), {
      headers: { cookie: "sb=token", origin },
      method: "POST",
    });
  });

  it("登录令牌快过期时不接力，等打开进度页时再继续", async () => {
    tokenExpiresIn(importJobRunBudgetMilliseconds);
    mocks.runJob.mockResolvedValue({ state: "remaining" });

    await handleImportJobRunRequest(request(), jobId);
    await runAfter();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("执行出错时只记安全日志", async () => {
    mocks.runJob.mockRejectedValue(new Error("database secret"));

    await handleImportJobRunRequest(request(), jobId);
    await runAfter();

    expect(mocks.loggerError).toHaveBeenCalledWith(
      "[dataImport] import job run failed",
      { errorName: "Error", jobId, ledgerId },
    );
  });

  it.each([
    ["没有 Origin", { headers: { cookie: "sb=token" } }, 403],
    [
      "来自其他网站",
      { headers: { cookie: "sb=token", origin: "https://evil.example" } },
      403,
    ],
    [
      "账本 ID 不是 UUID",
      { path: `/api/import-jobs/${jobId}/run?ledgerId=x` },
      400,
    ],
  ])("%s时拒绝", async (_name, input, status) => {
    const response = await handleImportJobRunRequest(request(input), jobId);

    expect(response.status).toBe(status);
    expect(mocks.after).not.toHaveBeenCalled();
  });

  it("不是本人所在账本或没有登录时返回 404", async () => {
    mocks.getCurrentLedgerContext.mockResolvedValueOnce({
      ledgers: [],
      userId,
    });
    expect((await handleImportJobRunRequest(request(), jobId)).status).toBe(
      404,
    );

    mocks.getCurrentLedgerContext.mockRejectedValueOnce(
      new Error("NEXT_REDIRECT"),
    );
    expect((await handleImportJobRunRequest(request(), jobId)).status).toBe(
      404,
    );
    expect(mocks.after).not.toHaveBeenCalled();
  });
});
