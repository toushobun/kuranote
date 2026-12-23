import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("internal/recurring/recurringAutoRun", () => ({
  executeRecurringAutoEntries: vi.fn(),
}));

import { handleRecurringAutoRequest } from "./recurringAutoRoute";

const url = "http://localhost/api/cron/recurring-entries";

describe("定期记账自动记下 Cron 鉴权", () => {
  it("密钥不对时拒绝", async () => {
    const run = vi.fn();
    const response = await handleRecurringAutoRequest(
      new Request(url, { headers: { Authorization: "Bearer incorrect" } }),
      { run, secret: "test-secret" },
    );

    expect(response.status).toBe(401);
    expect(run).not.toHaveBeenCalled();
  });

  it("有效密钥执行并返回件数", async () => {
    const run = vi.fn().mockResolvedValue({ created: 2, failed: 0 });
    const response = await handleRecurringAutoRequest(
      new Request(url, { headers: { Authorization: "Bearer test-secret" } }),
      { run, secret: "test-secret" },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ created: 2, failed: 0 });
  });
});
