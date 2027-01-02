import { describe, expect, it } from "vitest";

import {
  extractReceiptCardLastDigits,
  findAccountByCardLastDigits,
} from "./receiptCardNumber";

describe("extractReceiptCardLastDigits", () => {
  it("中间遮住的卡号取最后 4 位", () => {
    expect(extractReceiptCardLastDigits("JCB\n会員番号 358403XXXXXX6337")).toBe(
      "6337",
    );
    expect(extractReceiptCardLastDigits("****-****-****-1234")).toBe("1234");
    expect(
      extractReceiptCardLastDigits("ｶｰﾄﾞ番号 ＊＊＊＊＊＊＊＊＊＊＊＊9876"),
    ).toBe("9876");
  });

  it("写着会员号 / 卡号时取号码的最后 4 位", () => {
    expect(extractReceiptCardLastDigits("カード番号: 1234 5678")).toBe("5678");
  });

  it("没有卡号时返回 null（电话号码、合计不算）", () => {
    expect(
      extractReceiptCardLastDigits("TEL 03-1234-5678\n合計 ¥1,280"),
    ).toBeNull();
  });
});

describe("findAccountByCardLastDigits", () => {
  const accounts = [
    { id: "jcb", card_last_digits: ["6337", "1024"] },
    { id: "visa", card_last_digits: ["8821"] },
    { id: "family", card_last_digits: ["8821"] },
    { id: "cash" },
  ];

  it("只有一个账户登记了这 4 位时返回它", () => {
    expect(findAccountByCardLastDigits("1024", accounts)?.id).toBe("jcb");
  });

  it("没登记、重复登记或没认出卡号时返回 null", () => {
    expect(findAccountByCardLastDigits("0000", accounts)).toBeNull();
    expect(findAccountByCardLastDigits("8821", accounts)).toBeNull();
    expect(findAccountByCardLastDigits(null, accounts)).toBeNull();
  });
});
