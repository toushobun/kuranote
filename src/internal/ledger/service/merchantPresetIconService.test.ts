import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { ledgerSetupMerchants } from "internal/ledger/entity/ledgerSetupTemplate/merchants";
import { executeMerchantPresetIconRefresh } from "./merchantPresetIconService";

describe("executeMerchantPresetIconRefresh", () => {
  it("把模板里所有官网交给批量补齐，并限制并发与截止时间", async () => {
    const storeMissingIcons = vi.fn().mockResolvedValue({ stored: 0 });

    await executeMerchantPresetIconRefresh({
      websiteIconService: { storeMissingIcons },
      now: () => 1_000,
    });

    const websiteUrls = ledgerSetupMerchants.flatMap(({ websiteUrl }) =>
      websiteUrl ? [websiteUrl] : [],
    );
    expect(websiteUrls.length).toBeGreaterThan(0);
    expect(storeMissingIcons).toHaveBeenCalledWith(websiteUrls, {
      concurrency: 4,
      deadline: 46_000,
    });
  });
});
