import type { LedgerSetupRegion } from "internal/ledger";
import type { MerchantSearchText } from "internal/merchant/entity/merchantSummary";

/** 合并商家时可选的目标商家（#1237）。 */
export type MerchantMergeOption = {
  displayName: string;
  iconUrl: string | null;
  id: string;
  /** 正式名：合并后名称从两边正式名中选择。 */
  name: string;
  recordCount: number;
  searchTexts: MerchantSearchText[];
  /** 与被合并商家写法相近（名称或别名）。 */
  similar: boolean;
};

/** 合并商家时可选的、还没添加到账本的预设商家（#1250）。 */
export type MerchantMergePresetOption = {
  iconUrl: string | null;
  key: string;
  name: string;
  regions: LedgerSetupRegion[];
  searchTexts: MerchantSearchText[];
  similar: boolean;
  tagNames: string[];
};

export type MerchantMergeOptions = {
  options: MerchantMergeOption[];
  presets: MerchantMergePresetOption[];
  sourceRecordCount: number;
};
