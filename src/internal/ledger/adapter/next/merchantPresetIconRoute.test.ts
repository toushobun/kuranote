import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { handleMerchantPresetIconRequest } from "./merchantPresetIconRoute";

const url = "http://localhost/api/cron/merchant-preset-icons";

describe("merchant-preset-icons Cron", () => {
  it("未授权时不执行补齐", async () => {
    const refresh = vi.fn();
    const response = await handleMerchantPresetIconRequest(new Request(url), {
      secret: "secret",
      refresh,
    });
    expect(response.status).toBe(401);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("合法密钥返回补齐摘要", async () => {
    const summary = { existing: 190, failed: 1, skipped: 0, stored: 3 };
    const response = await handleMerchantPresetIconRequest(
      new Request(url, { headers: { authorization: "Bearer secret" } }),
      { secret: "secret", refresh: vi.fn().mockResolvedValue(summary) },
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(summary);
  });

  it("补齐失败返回不含细节的 500", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await handleMerchantPresetIconRequest(
      new Request(url, { headers: { authorization: "Bearer secret" } }),
      {
        secret: "secret",
        refresh: vi.fn().mockRejectedValue(new Error("hidden service key")),
      },
    );
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("hidden");
    spy.mockRestore();
  });
});
