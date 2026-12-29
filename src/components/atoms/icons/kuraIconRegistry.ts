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
    label: "账户",
    src: "/assets/kura-icons/account.png",
  },
  category: {
    label: "分类",
    src: "/assets/kura-icons/category.png",
  },
  home: {
    label: "首页",
    src: "/assets/kura-icons/home",
    themed: true,
  },
  merchant: {
    label: "商家",
    src: "/assets/kura-icons/merchant.png",
  },
  profile: {
    label: "我的",
    src: "/assets/kura-icons/profile",
    themed: true,
  },
  quickRecord: {
    label: "记一笔",
    src: "/assets/kura-icons/quick-record",
    themed: true,
  },
  settings: {
    label: "设置",
    src: "/assets/kura-icons/settings.png",
  },
  statistics: {
    label: "统计",
    src: "/assets/kura-icons/statistics",
    themed: true,
  },
  transactions: {
    label: "明细",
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
