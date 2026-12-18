import {
  isKuraItemIconName,
  type KuraItemIconName,
} from "config/kuraItemIcons";
import type { AccountType } from "types/accounts";

/**
 * 图标文件长期缓存（next.config.ts 设为 immutable）。替换图标图片时把版本号加 1，
 * 浏览器才会重新下载。
 */
const KURA_ITEM_ICON_VERSION = 1;

export function getKuraItemIconSrc(name: KuraItemIconName) {
  return `/assets/kura-icons/items/${name}.webp?v=${KURA_ITEM_ICON_VERSION}`;
}

/** 数据库保存的图标 key；不在图标清单里时（理论上不会发生）显示默认图标。 */
export function resolveKuraItemIconName(
  value: string | null | undefined,
  fallback: KuraItemIconName = "default",
): KuraItemIconName {
  return value && isKuraItemIconName(value) ? value : fallback;
}

export const kuraItemIconByAccountType: Readonly<
  Record<AccountType, KuraItemIconName>
> = {
  bank: "bank",
  cash: "cash",
  credit_card: "credit-card",
  e_money: "e-money",
  other: "account-other",
};
