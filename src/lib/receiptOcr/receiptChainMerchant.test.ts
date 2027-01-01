import { describe, expect, it } from "vitest";

import { matchReceiptChainMerchant } from "./receiptChainMerchant";

const icon = (host: string) =>
  `https://example.supabase.co/storage/v1/object/public/website-icons/${host}`;

const merchants = [
  { id: "seven", name: "711", icon_url: icon("www.sej.co.jp") },
  { id: "lawson", name: "ローソン", icon_url: null },
  { id: "life", name: "ライフ", icon_url: icon("www.lifecorp.jp") },
  { id: "custom", name: "家附近的店", icon_url: "https://example.com/a.png" },
];

describe("matchReceiptChainMerchant", () => {
  it("全文里有连锁店名时，按商家头像的官网对应（浊点、长音认错也算）", () => {
    const text =
      "スセフンーワン\nJS森之宮団地店\n…\nセブンーイレブン\n50円引クーポン";
    expect(matchReceiptChainMerchant(text, null, merchants)).toBe("seven");
  });

  it("印着连锁店的登録番号时直接对应", () => {
    expect(
      matchReceiptChainMerchant("認不出店名", "T3010001033375", merchants),
    ).toBe("seven");
  });

  it("没有官网头像时，商家名就是连锁店名也算", () => {
    expect(matchReceiptChainMerchant("ローソン 大阪店", null, merchants)).toBe(
      "lawson",
    );
  });

  it("LIFE 的セントラルスクエア店牌、登録番号都对应到 ライフ", () => {
    expect(
      matchReceiptChainMerchant(
        "CENTRAL セントラルスクエア\nSQUARE 森/宮店",
        null,
        merchants,
      ),
    ).toBe("life");
    expect(
      matchReceiptChainMerchant("認不出店名", "T9010001060208", merchants),
    ).toBe("life");
  });

  it("没有连锁店名或账本里没有这家商家时返回 null", () => {
    expect(
      matchReceiptChainMerchant("スーパー玉出", null, merchants),
    ).toBeNull();
    expect(matchReceiptChainMerchant("個人商店", null, merchants)).toBeNull();
  });
});
