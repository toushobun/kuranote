/** 账户的卡号后四位（拍照记账按小票上印的卡号末尾对应付款账户，#1583）。 */
export const cardLastDigitsLength = 4;
export const maxCardLastDigitsCount = 10;

const cardLastDigitsPattern = /^\d{4}$/;

/** 输入框里只留数字（全角转半角），最多 4 位。 */
export function normalizeCardLastDigitsInput(input: string) {
  return input
    .normalize("NFKC")
    .replace(/\D/g, "")
    .slice(0, cardLastDigitsLength);
}

/** 去重后返回；有不是 4 位数字的或超过 10 个时返回 null。 */
export function parseCardLastDigits(
  values: readonly string[],
): string[] | null {
  const unique = [...new Set(values.map((value) => value.trim()))];
  if (unique.length > maxCardLastDigitsCount) return null;
  return unique.every((value) => cardLastDigitsPattern.test(value))
    ? unique
    : null;
}
