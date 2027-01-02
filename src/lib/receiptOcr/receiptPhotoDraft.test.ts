import { describe, expect, it } from "vitest";
import {
  buildReceiptPhotoDraft,
  matchReceiptMerchant,
} from "./receiptPhotoDraft";

const merchants = [
  { id: "seven", name: "セブン-イレブン", searchTexts: [] },
  { id: "kohyo", name: "KOHYO超市", searchTexts: [] },
  {
    id: "hanamasa",
    name: "ハナマサ",
    searchTexts: [{ kind: "alias" as const, text: "肉のハナマサ" }],
  },
  {
    id: "noted",
    name: "公司",
    searchTexts: [{ kind: "note" as const, text: "ローソン" }],
  },
];

const fields = {
  total: 7439,
  date: "2026-12-24",
  time: "18:05",
  registrationNumber: null,
  storeName: "肉のハナマサ 新宿店",
};

describe("matchReceiptMerchant", () => {
  it("店名包含正式名或别名时匹配，取最长的那个", () => {
    expect(matchReceiptMerchant("肉のハナマサ 新宿店", merchants)).toBe(
      "hanamasa",
    );
    expect(matchReceiptMerchant("セブンイレブン 渋谷店", merchants)).toBe(
      "seven",
    );
  });
  it("商家名包含店名里的一个词时也匹配（3 个字以上）", () => {
    expect(matchReceiptMerchant("KOHYO SUFRMARKE", merchants)).toBe("kohyo");
    expect(matchReceiptMerchant("JR 森ノ宮", merchants)).toBeNull();
  });
  it("商家备注不参与匹配，没有店名或找不到时返回 null", () => {
    expect(matchReceiptMerchant("ローソン 新宿店", merchants)).toBeNull();
    expect(matchReceiptMerchant(null, merchants)).toBeNull();
  });
});

describe("buildReceiptPhotoDraft", () => {
  it("明细对得上合计时逐条填写，商品名作为备注，外税另记", () => {
    expect(
      buildReceiptPhotoDraft(
        {
          fields,
          receiptItems: {
            items: [
              { name: "牛肩ロース", amount: 2799 },
              { name: "豚バラ", amount: 4089, quantity: 2 },
            ],
            tax: 551,
            matchesTotal: true,
          },
        },
        merchants,
      ),
    ).toEqual({
      merchantId: "hanamasa",
      date: "2026-12-24",
      time: "18:05",
      items: [
        {
          amount: 2799,
          name: "牛肩ロース",
          label: "牛肩里脊",
          note: "牛肩里脊",
        },
        {
          amount: 4089,
          name: "豚バラ",
          label: "猪五花",
          quantity: 2,
          note: "猪五花 ×2",
        },
      ],
      tax: 551,
      paymentMethod: null,
      cardLastDigits: null,
    });
  });
  it("明细对不上合计时只填一条合计", () => {
    expect(
      buildReceiptPhotoDraft(
        {
          fields,
          receiptItems: {
            items: [{ name: "牛肩ロース", amount: 2799 }],
            tax: 0,
            matchesTotal: false,
          },
        },
        merchants,
      )?.items,
    ).toEqual([{ amount: 7439 }]);
  });
  it("合计和明细都认不出来时返回 null", () => {
    expect(
      buildReceiptPhotoDraft(
        {
          fields: { ...fields, total: null },
          receiptItems: { items: [], tax: 0, matchesTotal: false },
        },
        merchants,
      ),
    ).toBeNull();
  });

  it("店名对不上时按全文里的连锁店名找商家（商家名写成简称、头像是官网）", () => {
    const draft = buildReceiptPhotoDraft(
      {
        text: "スセフンーワン\nセブンーイレブン",
        fields: { ...fields, storeName: "スセフンーワン" },
        receiptItems: { items: [], tax: 0, matchesTotal: false },
      },
      [
        {
          id: "seven711",
          name: "711",
          icon_url:
            "https://example.supabase.co/storage/v1/object/public/website-icons/www.sej.co.jp",
          searchTexts: [],
        },
      ],
    );
    expect(draft?.merchantId).toBe("seven711");
  });

  it("全文里的卡号末尾 4 位带进草稿（#1583）", () => {
    const draft = buildReceiptPhotoDraft(
      {
        text: "JCB\n会員番号 358403XXXXXX6337",
        fields,
        receiptItems: { items: [], tax: 0, matchesTotal: false },
      },
      merchants,
    );
    expect(draft?.cardLastDigits).toBe("6337");
  });

  it("认不出商品词的明细不写备注", () => {
    const draft = buildReceiptPhotoDraft(
      {
        fields: { ...fields, total: 188 },
        receiptItems: {
          items: [{ name: "S8B本生本 ス 439", amount: 188, quantity: 2 }],
          tax: 0,
          matchesTotal: true,
        },
      },
      [],
    );
    expect(draft?.items).toEqual([
      { amount: 188, name: "S8B本生本 ス 439", quantity: 2 },
    ]);
  });
});
