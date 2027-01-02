import { voidTransactions } from "internal/transaction/adapter/next/actions";
import {
  loadStep4TransactionGroupItems,
  loadStep4TransactionGroupPage,
  loadStep4TransactionGroupView,
  loadTransactionMerchantTotal,
} from "internal/transaction/adapter/next/loadTransactionViews";

/** 明细页模板用的 Server Action；page 与 loading（先显示上次内容时）共用。 */
export const transactionsPageActions = {
  deleteTransactionsAction: voidTransactions,
  loadFilteredGroupItemsAction: loadStep4TransactionGroupItems,
  loadFilteredGroupsAction: loadStep4TransactionGroupPage,
  loadGroupViewAction: loadStep4TransactionGroupView,
  loadMerchantTotalAction: loadTransactionMerchantTotal,
};
