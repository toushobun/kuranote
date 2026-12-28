import { describe, expect, it } from "vitest";
import { detectReceiptPaymentMethod } from "./receiptPaymentMethod";

describe("detectReceiptPaymentMethod", () => {
  it("QUICPay 小票上也有「クレジット売上票」，按 QUICPay 算", () => {
    expect(
      detectReceiptPaymentMethod(
        "合計 ¥881\nQUICPay支払 ¥881\nクレジット売上票\nQUICPay番号 ****8389",
      ),
    ).toBe("quicpay");
  });

  it("交通系、PayPay、信用卡、现金", () => {
    expect(detectReceiptPaymentMethod("交通系IC支払 ¥500")).toBe("transit");
    expect(detectReceiptPaymentMethod("ICOCA 残高 1,200")).toBe("transit");
    expect(detectReceiptPaymentMethod("PayPay ¥300")).toBe("paypay");
    expect(detectReceiptPaymentMethod("ｸﾚｼﾞｯﾄ ¥3,000")).toBe("credit");
    expect(detectReceiptPaymentMethod("お預り ¥1,000\nお釣り ¥119")).toBe(
      "cash",
    );
    expect(detectReceiptPaymentMethod("iD支払 ¥200")).toBe("id");
  });

  it("没印支付方式时为 null", () => {
    expect(detectReceiptPaymentMethod("合計 ¥881")).toBeNull();
  });
});
