import {
  addMerchantPresets,
  loadMerchantPresets,
} from "internal/merchant/adapter/next/actions";
import {
  deleteRecurringEntry,
  previewRecurringDates,
  saveRecurringEntry,
} from "internal/recurring/adapter/next/actions";
import {
  loadRecurringEditorDefaults,
  loadRecurringEntry,
} from "internal/recurring/adapter/next/loadRecurringViews";
import { todayIn } from "internal/recurring/util/recurringClock";
import {
  loadNewTransactionView,
  loadRefundPickerPage,
  loadReimbursementPickerPage,
} from "internal/transaction/adapter/next/loadTransactionViews";
import { ReceiptCreationProvider } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import { TransactionIncomeLinksProvider } from "organisms/transactions/TransactionForm/TransactionIncomeLinksContext";
import { RecurringEntryEditorTemplate } from "templates/recurring/RecurringEntryEditor/RecurringEntryEditor";
import { accountOptionsForRecurring } from "utils/recurring/recurringAccountOptions";

import { loadReceiptCreationView } from "../transactions/loadReceiptCreationView";

const incomeLinksValue = {
  loadRefundPageAction: loadRefundPickerPage,
  loadReimbursementPageAction: loadReimbursementPickerPage,
};

/** 定期记账新增 / 编辑页共用：「记什么」用的记一笔数据与规则。 */
export async function RecurringEditorPage({
  entryId,
}: {
  entryId: string | null;
}) {
  const [entry, defaults, view, receiptCreation] = await Promise.all([
    entryId ? loadRecurringEntry(entryId) : null,
    loadRecurringEditorDefaults(),
    loadNewTransactionView(),
    loadReceiptCreationView(),
  ]);
  return (
    <TransactionIncomeLinksProvider value={incomeLinksValue}>
      <ReceiptCreationProvider data={receiptCreation}>
        <RecurringEntryEditorTemplate
          defaults={
            entry
              ? { ...defaults, today: todayIn(entry.schedule.holidayCountry) }
              : defaults
          }
          deleteAction={deleteRecurringEntry}
          entry={entry}
          flow={{
            accountOptions: accountOptionsForRecurring(view, entry?.template),
            addPresetsAction: addMerchantPresets,
            categoryOptions: view.categoryOptions,
            frequentMerchants: view.frequentMerchants,
            ledgerId: view.ledgerId,
            loadPresetsAction: loadMerchantPresets,
            merchantOptions: view.merchantOptions,
            merchantTags: view.merchantTags,
            multiAccountPaymentEnabled: view.multiAccountPaymentEnabled,
            transactionItemSpecialStatusEnabled:
              view.transactionItemSpecialStatusEnabled,
          }}
          previewAction={previewRecurringDates}
          saveAction={saveRecurringEntry}
        />
      </ReceiptCreationProvider>
    </TransactionIncomeLinksProvider>
  );
}
