import type { ThemeColorKey } from "theme/themeColorTokens";

export type LedgerCreateDefaultsInput = {
  email: string;
  inheritedCurrency?: string;
  userId: string;
};

export type LedgerCreateDefaults = {
  defaults: {
    baseCurrency: string;
    displayColor: ThemeColorKey;
    displayName: string;
    ledgerName: string;
  };
};

/** 创建账本时自动创建的大分类：名称与图标 key（确认一览展示用）。 */
export type LedgerDefaultRootCategory = { iconName: string; name: string };
