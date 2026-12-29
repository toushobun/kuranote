import type { MerchantEntrySuggestions } from "internal/transaction";
import type { PickerColumns } from "internal/user";
import type { TransactionAccountOption } from "types/transactions";

export type AccountStepProps = {
  accounts: TransactionAccountOption[];
  /** 网格每行个数（抽屉设置里选择，按「账户」单独保存）。 */
  columns?: PickerColumns;
  recommendedAccountIds?: MerchantEntrySuggestions["recommendedAccountIds"];
  /** 「推荐」最多显示几个（抽屉设置里选择）。 */
  recommendedCount?: number;
  selectedAccount?: TransactionAccountOption;
  onSelect: (account: TransactionAccountOption) => void;
  /** 没有账户时空状态里的「新增账户」；不传时不显示（无管理权限时不传）。 */
  onAddAccount?: (
    onCreated: (account: TransactionAccountOption) => Promise<boolean | void>,
  ) => void;
};
