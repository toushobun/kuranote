import { categoryIconGroups } from "./categoryIcons";
import type { KuraItemIconName } from "./kuraItemIcons";

export type EntityAvatarPresetOption = {
  icon: KuraItemIconName;
  keywords: readonly string[];
  label: string;
};

export type EntityAvatarPresetGroup = {
  id: string;
  label: string;
  options: readonly EntityAvatarPresetOption[];
};

/** 账户头像额外放在最前面的一组（#1149）。 */
const accountPresetGroup: EntityAvatarPresetGroup = {
  id: "account",
  label: "账户",
  options: [
    { icon: "cash", keywords: ["现金", "钱包"], label: "现金" },
    { icon: "bank", keywords: ["银行", "储蓄卡"], label: "银行" },
    { icon: "credit-card", keywords: ["信用卡", "卡"], label: "信用卡" },
    { icon: "e-money", keywords: ["电子钱包", "支付"], label: "电子钱包" },
    { icon: "ic-card", keywords: ["交通卡", "Suica", "IC"], label: "交通卡" },
    { icon: "coin", keywords: ["硬币", "零钱"], label: "零钱" },
    { icon: "deposit", keywords: ["存款", "定期"], label: "存款" },
    { icon: "investment", keywords: ["投资", "证券", "基金"], label: "投资" },
  ],
};

const accountPresetIcons = new Set<string>(
  accountPresetGroup.options.map((option) => option.icon),
);

/** 账户头像：「账户」一组放最前，分类图标里同样的图标不再重复出现。 */
const accountPresetGroups: readonly EntityAvatarPresetGroup[] = [
  accountPresetGroup,
  ...categoryIconGroups
    .map((group) => ({
      ...group,
      options: group.options.filter(
        (option) => !accountPresetIcons.has(option.icon),
      ),
    }))
    .filter((group) => group.options.length > 0),
];

/** 更换头像抽屉的预设图标分组：复用分类图标清单（不重复），账户多一组「账户」。 */
export function getEntityAvatarPresetGroups(
  kind: "account" | "merchant",
): readonly EntityAvatarPresetGroup[] {
  return kind === "account" ? accountPresetGroups : categoryIconGroups;
}
