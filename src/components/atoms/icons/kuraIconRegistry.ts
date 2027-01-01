import { translate } from "i18n/translate";

export type KuraIconEntry = {
  /** themed 时不含主题后缀与扩展名，实际文件为 `${src}_${assetSuffix}.webp` */
  src: string;
  /** 默认无障碍标签 */
  label: string;
  /** 按用户主题换色的图标（底部导航） */
  themed?: boolean;
};

export const KURA_ICON_NAMES = [
  "home",
  "transactions",
  "quickRecord",
  "statistics",
  "profile",
  "account",
  "category",
  "merchant",
  "settings",
] as const;

export type KuraIconName = (typeof KURA_ICON_NAMES)[number];

export const kuraIconRegistry: Record<KuraIconName, KuraIconEntry> = {
  account: {
    get label() {
      return translate("kuraIcon.kuraIconRegistry.account.label");
    },
    src: "/assets/kura-icons/account.png",
  },
  category: {
    get label() {
      return translate("kuraIcon.kuraIconRegistry.category.label");
    },
    src: "/assets/kura-icons/category.png",
  },
  home: {
    get label() {
      return translate("kuraIcon.kuraIconRegistry.home.label");
    },
    src: "/assets/kura-icons/home",
    themed: true,
  },
  merchant: {
    get label() {
      return translate("kuraIcon.kuraIconRegistry.merchant.label");
    },
    src: "/assets/kura-icons/merchant.png",
  },
  profile: {
    get label() {
      return translate("kuraIcon.kuraIconRegistry.profile.label");
    },
    src: "/assets/kura-icons/profile",
    themed: true,
  },
  quickRecord: {
    get label() {
      return translate("kuraIcon.kuraIconRegistry.quickRecord.label");
    },
    src: "/assets/kura-icons/quick-record",
    themed: true,
  },
  settings: {
    get label() {
      return translate("kuraIcon.kuraIconRegistry.settings.label");
    },
    src: "/assets/kura-icons/settings.png",
  },
  statistics: {
    get label() {
      return translate("kuraIcon.kuraIconRegistry.statistics.label");
    },
    src: "/assets/kura-icons/statistics",
    themed: true,
  },
  transactions: {
    get label() {
      return translate("kuraIcon.kuraIconRegistry.transactions.label");
    },
    src: "/assets/kura-icons/transactions",
    themed: true,
  },
};

/** 解析图标实际地址；按主题换色的图标拼上主题后缀。 */
export function resolveKuraIconSrc(
  entry: KuraIconEntry,
  themeAssetSuffix: string,
): string {
  return entry.themed ? `${entry.src}_${themeAssetSuffix}.webp` : entry.src;
}
