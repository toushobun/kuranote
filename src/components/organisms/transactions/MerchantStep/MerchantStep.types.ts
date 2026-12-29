import type { PickerColumns } from "internal/user";
import type { FrequentMerchant } from "internal/transaction";
import type { MerchantTag } from "types/merchants";
import type { MerchantEntryOptions } from "internal/merchant";

export type FlowMerchant = MerchantEntryOptions["merchants"][number];
export type MerchantStepProps = {
  merchants: FlowMerchant[];
  columns?: PickerColumns;
  /** 「常用商家」最多显示几个（抽屉设置里选择）。 */
  frequentCount?: number;
  merchantTags: MerchantTag[];
  frequentMerchants: FrequentMerchant[];
  /** 快速路线读取建议期间，被点中的商家显示加载状态。 */
  onSelect: (merchant: FlowMerchant) => void;
  /** 不传时不显示「新增商家」入口（无管理权限时不传）。 */
  onAddMerchant?: (name?: string) => void;
  selectedMerchantId?: string;
  /** 不传时不显示「从预设添加」入口（编辑记账，#962）。 */
  onAddPresets?: () => void;
};
