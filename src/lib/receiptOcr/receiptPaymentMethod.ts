/** 小票上印的支付方式（拍照记账按它记住用户选的付款账户）。 */
export const receiptPaymentMethods = [
  "quicpay",
  "id",
  "nanaco",
  "waon",
  "edy",
  "transit",
  "paypay",
  "rakuten_pay",
  "d_payment",
  "au_pay",
  "credit",
  "cash",
] as const;
export type ReceiptPaymentMethod = (typeof receiptPaymentMethods)[number];

// 越具体的越靠前：QUICPay/iD 小票上也印「クレジット売上票」，现金找零小票上可能有积分卡字样。
const patterns: readonly (readonly [ReceiptPaymentMethod, RegExp])[] = [
  ["quicpay", /quic\s*pay/i],
  ["id", /(?:^|[^a-z])id\s*(?:支払|支拂|払|売上|決済|利用)/i],
  ["nanaco", /nanaco\s*(?:支払|支拂|払|決済|利用)/i],
  ["waon", /waon\s*(?:支払|支拂|払|決済|利用)/i],
  ["edy", /edy\s*(?:支払|支拂|払|決済|利用)/i],
  [
    "transit",
    /(?:交通系|suica|icoca|pasmo|pitapa|manaca|toica|kitaca|sugoca|nimoca)/i,
  ],
  ["paypay", /pay\s*pay/i],
  ["rakuten_pay", /楽天\s*ペイ|rakuten\s*pay/i],
  ["d_payment", /d\s*払い/i],
  ["au_pay", /au\s*pay/i],
  ["credit", /クレジット|credit|ｸﾚｼﾞｯﾄ/i],
  ["cash", /現金|お預り|お預かり|御預り|お釣り|お釣|釣銭/],
];

export function detectReceiptPaymentMethod(
  text: string,
): ReceiptPaymentMethod | null {
  const normalized = text.normalize("NFKC");
  return patterns.find(([, pattern]) => pattern.test(normalized))?.[0] ?? null;
}
