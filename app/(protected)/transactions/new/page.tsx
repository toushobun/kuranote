import { flowMessages } from "config/transactionStepFlowMessages";
import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { loadReceiptCreationView } from "../loadReceiptCreationView";
import { ReceiptCreationProvider } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import { redirect } from "next/navigation";

import { transactionEditHref } from "config/paths";
import {
  addMerchantPresets,
  loadMerchantPresets,
} from "internal/merchant/adapter/next/actions";
import { createTransaction } from "internal/transaction/adapter/next/actions";
import {
  loadNewTransactionView,
  loadRefundPickerPage,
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

export default async function TransactionsNewPage({
  searchParams,
}: {
  searchParams: Promise<NewTransactionEntrySearchParams & { editId?: string }>;
}) {
  const params = await searchParams;
  const method = resolveNewTransactionEntry(params);
  const noLedgerPage = await loadNoLedgerPage(
    "transactionNew",
    method === "transfer" ? { title: flowMessages.transferTitle } : undefined,
  );
  if (noLedgerPage) return noLedgerPage;

  if (params.editId) {
    redirect(transactionEditHref(params.editId));
  }

  const [loadedView, receiptCreation] = await Promise.all([
    loadNewTransactionView(params),
    loadReceiptCreationView(),
  ]);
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
            accountOptions={view.accountOptions}
            addPresetsAction={addMerchantPresets}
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
          />
        </ReceiptCreationProvider>
      </TransactionIncomeLinksProvider>
    </NewTransactionVisualFrame>
  );
}
