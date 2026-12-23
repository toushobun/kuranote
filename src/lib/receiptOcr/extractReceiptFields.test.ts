import { describe, expect, it } from "vitest";

import {
  extractReceiptFields,
  normalizeReceiptText,
  parseAmount,
} from "./extractReceiptFields";

describe("extractReceiptFields", () => {
  it("取出便利店小票的合计、日期时间、登録番号与店名", () => {
    const text = [
      "セブンイレブン",
      "S森之宮団地店",
      "大阪府大阪市城東区森之宮1-5-",
      "電話：06-6962-3705 レジ #1",
      "事業者登録番号T3010001033375",
      "2026年12月11日（金）12：09 責185",
      "クリーミー海老ドリア *460",
      "小 計(税抜8%) ￥1,356",
      "合 言十 ￥1，467",
      "QUICPay支払 ￥1，467",
    ].join("\n");

    expect(extractReceiptFields(text)).toEqual({
      total: 1467,
      date: "2026-12-11",
      time: "12:09",
      registrationNumber: "T3010001033375",
      storeName: "セブンイレブン S森之宮団地店",
    });
  });

  it("「合計」被认成「合售十」、金额小数点被认成「。」时也能取出合计", () => {
    const text = ["小营十 ￥12,896", "合售十 ￥13。927"].join("\n");
    expect(extractReceiptFields(text).total).toBe(13927);
  });

  it("两栏拼成一行时取「合計」之后的第一个金额，不取积分行", () => {
    const text = ["承番号 合計 税送料 ¥6,649 ¥0", "合計獲得ポイント 22点"].join(
      "\n",
    );
    expect(extractReceiptFields(text).total).toBe(6649);
  });

  it("千位分隔符前后有空格时也当作一个金额", () => {
    expect(extractReceiptFields("合 計 QUICPay支 ￥ 3, 326").total).toBe(3326);
  });

  it("合计金额在下一行时取下一行", () => {
    expect(extractReceiptFields("合計\n¥6,649").total).toBe(6649);
  });

  it("不把「税合計」「小計」当作合计", () => {
    const text = ["小計 ¥7,761", "(税合計 ¥627)", "合計 ¥8,388"].join("\n");
    expect(extractReceiptFields(text).total).toBe(8388);
  });

  it("没有「合計」行时用支付行里出现最多的金额", () => {
    const text = ["QUICPay支払 ¥1,467", "金額 ¥1,467", "お預り ¥2,000"].join(
      "\n",
    );
    expect(extractReceiptFields(text).total).toBe(1467);
  });

  it("不把「お買上商品数」等件数当作金额", () => {
    const text = ["お買上商品数：12", "QUICPay支払 ¥3,326"].join("\n");
    expect(extractReceiptFields(text).total).toBe(3326);
  });

  it("有「請求金額」时优先取它，不取「保険外合計」", () => {
    const text = ["保険外合計 300", "合計金額 5,480", "請求金額 5,480円"].join(
      "\n",
    );
    expect(extractReceiptFields(text).total).toBe(5480);
  });

  it("认出令和日期", () => {
    expect(extractReceiptFields("発行日 令和08年10月31日").date).toBe(
      "2026-10-31",
    );
    expect(extractReceiptFields("令和元年5月1日").date).toBe("2019-05-01");
  });

  it("支付行金额出现次数相同时取较大的", () => {
    const text = ["QUICPay支払 ¥1", "お買上金額 ¥8,388"].join("\n");
    expect(extractReceiptFields(text).total).toBe(8388);
  });

  it("日期与时间粘在一起时也能分开", () => {
    expect(extractReceiptFields("2026/12/1823:46#600502")).toMatchObject({
      date: "2026-12-18",
      time: "23:46",
    });
  });

  it("登録番号位数不对时不取", () => {
    expect(
      extractReceiptFields("登録番号 T601110106301").registrationNumber,
    ).toBeNull();
  });

  it("分店名只取行尾「…店」那一段", () => {
    const text = [
      "肉のハナマサ",
      "大阪府大阪市城東区鴫野西2-19-26 京橋店",
    ].join("\n");
    expect(extractReceiptFields(text).storeName).toBe("肉のハナマサ 京橋店");
  });

  it("什么都认不出时各字段为 null", () => {
    expect(extractReceiptFields("")).toEqual({
      total: null,
      date: null,
      time: null,
      registrationNumber: null,
      storeName: null,
    });
  });
});

describe("normalizeReceiptText", () => {
  it("全角转半角并把简体字形换回日文字形", () => {
    expect(normalizeReceiptText("登绿备号（内消费税等）１２")).toBe(
      "登録番号(内消費税等)12",
    );
  });
});

describe("parseAmount", () => {
  it("去掉千位分隔符", () => {
    expect(parseAmount("1,467")).toBe(1467);
    expect(parseAmount("8。388")).toBe(8388);
    expect(parseAmount("-130")).toBe(-130);
  });

  it("不是数字时返回 null", () => {
    expect(parseAmount("abc")).toBeNull();
  });
});
