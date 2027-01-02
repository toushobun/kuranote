import { translate } from "i18n/translate";
import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { loadReceiptCreationView } from "../loadReceiptCreationView";
import { ReceiptCreationProvider } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import { redirect } from "next/navigation";

import {
  recurringDueDateParam,
  recurringEntryParam,
  transactionCopyFromParam,
  transactionEditHref,
} from "config/paths";
import { loadRecurringPendingEntry } from "internal/recurring/adapter/next/loadRecurringViews";
import { dueDateTransactionAt } from "internal/recurring/util/recurringClock";
import { templateToDraft } from "utils/recurring/recurringTemplate";
import {
  addMerchantPresets,
  loadMerchantPresets,
} from "internal/merchant/adapter/next/actions";
import { createTransaction } from "internal/transaction/adapter/next/actions";
import {
  loadNewTransactionView,
  loadRefundPickerPage,
  loadTransactionCopyDraft,
  loadReimbursementPickerPage,
} from "internal/transaction/adapter/next/loadTransactionViews";
import {
  resolveNewTransactionEntry,
  type NewTransactionEntrySearchParams,
} from "internal/transaction/adapter/next/newTransactionEntry";
import { TransactionIncomeLinksProvider } from "organisms/transactions/TransactionForm/TransactionIncomeLinksContext";
import { QueuedNewTransactionStepFlow } from "templates/transactions/QueuedTransactionTemplates";
import { TransactionPermissionDenied } from "templates/transactions/TransactionFormPage";
import { NewTransactionVisualFrame } from "templates/transactions/NewTransactionVisualFrame";
import { accountOptionsForRecurring } from "utils/recurring/recurringAccountOptions";

export default async function TransactionsNewPage({
  searchParams,
}: {
  searchParams: Promise<
    NewTransactionEntrySearchParams & {
      editId?: string;
      [recurringDueDateParam]?: string;
      [recurringEntryParam]?: string;
      [transactionCopyFromParam]?: string;
    }
  >;
}) {
  const params = await searchParams;
  const method = resolveNewTransactionEntry(params);
  const noLedgerPage = await loadNoLedgerPage(
    "transactionNew",
    method === "transfer"
      ? { title: translate("transactionStepFlow.flow.transferTitle") }
      : undefined,
  );
  if (noLedgerPage) return noLedgerPage;

  if (params.editId) {
    redirect(transactionEditHref(params.editId));
  }

  const [loadedView, receiptCreation, recurring, copyDraft] = await Promise.all(
    [
      loadNewTransactionView(params),
      loadReceiptCreationView(),
      loadRecurringPendingEntry(
        params[recurringEntryParam],
        params[recurringDueDateParam],
      ),
      loadTransactionCopyDraft(params[transactionCopyFromParam]),
    ],
  );
  const {
    canWriteTransactions,
    frequentMerchants,
    ledgerId,
    merchantTags,
    ...view
  } = loadedView;

  if (canWriteTransactions === false) {
    return (
      <NewTransactionVisualFrame>
        <TransactionPermissionDenied />
      </NewTransactionVisualFrame>
    );
  }

  const incomeLinksValue = {
    loadRefundPageAction: loadRefundPickerPage,
    loadReimbursementPageAction: loadReimbursementPickerPage,
  };

  return (
    <NewTransactionVisualFrame fullScreenEntry>
      <TransactionIncomeLinksProvider value={incomeLinksValue}>
        <ReceiptCreationProvider data={receiptCreation}>
          <QueuedNewTransactionStepFlow
            action={createTransaction}
            accountOptions={accountOptionsForRecurring(
              view,
              recurring?.entry.template,
            )}
            addPresetsAction={addMerchantPresets}
            copyDraft={copyDraft}
            categoryOptions={view.categoryOptions}
            frequentMerchants={frequentMerchants}
            initialMethod={loadedView.offsetEntry ? "merchant" : method}
            offsetEntry={loadedView.offsetEntry}
            ledgerId={ledgerId}
            loadPresetsAction={loadMerchantPresets}
            merchantOptions={view.merchantOptions}
            merchantTags={merchantTags}
            multiAccountPaymentEnabled={view.multiAccountPaymentEnabled}
            transactionItemSpecialStatusEnabled={
              view.transactionItemSpecialStatusEnabled
            }
            recurringOccurrence={
              recurring
                ? {
                    draft: templateToDraft(
                      recurring.entry.template,
                      dueDateTransactionAt(
                        recurring.entry.schedule.holidayCountry,
                        recurring.dueDate,
                      ),
                      { zeroAsEmpty: true },
                    ),
                    dueDate: recurring.dueDate,
                    entryId: recurring.entry.id,
                  }
                : null
            }
          />
        </ReceiptCreationProvider>
      </TransactionIncomeLinksProvider>
    </NewTransactionVisualFrame>
  );
}
