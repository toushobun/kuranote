import type { AccountType } from "types/accounts";

/** KuraNote 风格物件图标（#1150）。图片为 160px 正方形透明 WebP，主体四周留白一致。 */
export const KURA_ITEM_ICON_NAMES = [
  "bank",
  "cash",
  "convenienceStore",
  "creditCard",
  "eMoney",
  "food",
  "home",
  "income",
  "medicine",
  "refund",
  "supermarket",
  "train",
] as const;

export type KuraItemIconName = (typeof KURA_ITEM_ICON_NAMES)[number];

export const kuraItemIconSrc: Record<KuraItemIconName, string> = {
  bank: "/assets/kura-icons/items/bank.webp",
  cash: "/assets/kura-icons/items/cash.webp",
  convenienceStore: "/assets/kura-icons/items/convenience-store.webp",
  creditCard: "/assets/kura-icons/items/credit-card.webp",
  eMoney: "/assets/kura-icons/items/e-money.webp",
  food: "/assets/kura-icons/items/food.webp",
  home: "/assets/kura-icons/items/home.webp",
  income: "/assets/kura-icons/items/income.webp",
  medicine: "/assets/kura-icons/items/medicine.webp",
  refund: "/assets/kura-icons/items/refund.webp",
  supermarket: "/assets/kura-icons/items/supermarket.webp",
  train: "/assets/kura-icons/items/train.webp",
};

/** 分类 / 商家分类的 emoji 中已有 KuraNote 图标的部分；其余 emoji 继续原样显示。 */
const kuraItemIconByEmoji: ReadonlyMap<string, KuraItemIconName> = new Map([
  ["🍽️", "food"],
  ["🍚", "food"],
  ["🍴", "food"],
  ["🛒", "supermarket"],
  ["🚃", "train"],
  ["🏠", "home"],
  ["💊", "medicine"],
  ["💰", "income"],
  ["💴", "cash"],
  ["🏦", "bank"],
  ["💳", "creditCard"],
  ["🏪", "convenienceStore"],
]);

/** 系统分类按 system_key 优先使用专用图标（退款的 emoji 与现金相同）。 */
const kuraItemIconBySystemKey: Readonly<Record<string, KuraItemIconName>> = {
  refund: "refund",
};

export const kuraItemIconByAccountType: Readonly<
  Partial<Record<AccountType, KuraItemIconName>>
> = {
  bank: "bank",
  cash: "cash",
  credit_card: "creditCard",
  e_money: "eMoney",
};

export function resolveKuraItemIcon({
  emoji,
  systemKey,
}: {
  emoji: string;
  systemKey?: string | null;
}): KuraItemIconName | null {
  const bySystemKey = systemKey
    ? kuraItemIconBySystemKey[systemKey]
    : undefined;

  return bySystemKey ?? kuraItemIconByEmoji.get(emoji.trim()) ?? null;
}
