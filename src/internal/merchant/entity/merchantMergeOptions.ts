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

export type MerchantMergeOptions = {
  options: MerchantMergeOption[];
  sourceRecordCount: number;
};
