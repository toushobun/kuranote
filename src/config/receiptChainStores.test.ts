import { describe, expect, it } from "vitest";

import { ledgerSetupMerchants } from "internal/ledger/entity/ledgerSetupTemplate/merchants";

import { receiptChainStores } from "./receiptChainStores";

describe("receiptChainStores", () => {
  it("每家连锁店的官网域名都对得上预设商家的官网（商家头像按官网主机名对应）", () => {
    const hosts = ledgerSetupMerchants.flatMap((merchant) =>
      merchant.websiteUrl ? [new URL(merchant.websiteUrl).hostname] : [],
    );
    const missing = receiptChainStores
      .map((store) => store.domain)
      .filter(
        (domain) =>
          !hosts.some((host) => host === domain || host.endsWith(`.${domain}`)),
      );
    expect(missing).toEqual([]);
  });
});
