import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("internal/activityLog/activityLogCleanup", () => ({
  executeActivityLogCleanup: vi.fn(),
}));

import { handleActivityLogCleanupRequest } from "./activityLogCleanupRoute";

const url = "http://localhost/api/cron/activity-cleanup";

describe("操作记录清理 Cron 鉴权", () => {
  it("未设置 CRON_SECRET 拒绝执行", async () => {
    const cleanup = vi.fn();
    const response = await handleActivityLogCleanupRequest(new Request(url), {
      cleanup,
      secret: "",
    });

    expect(response.status).toBe(503);
    expect(cleanup).not.toHaveBeenCalled();
  });

  it("密钥不对时拒绝", async () => {
    const cleanup = vi.fn();
    const response = await handleActivityLogCleanupRequest(
      new Request(url, { headers: { Authorization: "Bearer incorrect" } }),
      { cleanup, secret: "test-secret" },
    );

    expect(response.status).toBe(401);
    expect(cleanup).not.toHaveBeenCalled();
  });

  it("有效密钥执行并返回计数", async () => {
    const summary = { cleared: 3, deleted: 1 };
    const cleanup = vi.fn().mockResolvedValue(summary);
    const response = await handleActivityLogCleanupRequest(
      new Request(url, { headers: { Authorization: "Bearer test-secret" } }),
      { cleanup, secret: "test-secret" },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(summary);
  });
});
