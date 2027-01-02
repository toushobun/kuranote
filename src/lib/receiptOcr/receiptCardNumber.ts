/**
 * 小票上印的卡号末尾 4 位（「358403XXXXXX6337」「****-****-****-1234」「会員番号 …6337」），
 * 拍照记账按它对应登记了卡号后四位的付款账户（#1583）。认不出返回 null。
 */
// 遮住的位：X、*、•、#（OCR 也会认成 ×、米）；写着卡号时只在同一行里找。
const MASKED = /[X*•#×米]{3,}[\s-]*(\d{4})(?!\d)/i;
const LABELED =
  /(?:会員番号|カード番号|カードNo|card\s*no|クレジット番号)[.:： \t]*[\dX*•#×米 \t-]*(\d{4})(?![\d*X])/i;

export function extractReceiptCardLastDigits(text: string): string | null {
  const normalized = text.normalize("NFKC");
  return (
    normalized.match(MASKED)?.[1] ?? normalized.match(LABELED)?.[1] ?? null
  );
}

/** 只有一个账户登记了这 4 位时返回该账户，否则 null。 */
export function findAccountByCardLastDigits<
  T extends { card_last_digits?: readonly string[] },
>(digits: string | null, accounts: readonly T[]): T | null {
  if (!digits) return null;
  const matched = accounts.filter((account) =>
    account.card_last_digits?.includes(digits),
  );
  return matched.length === 1 ? matched[0]! : null;
}
