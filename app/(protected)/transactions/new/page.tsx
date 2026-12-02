import { flowMessages } from "config/transactionStepFlowMessages";
import { noLedgerMessages } from "config/noLedgerMessages";
import { loadNoLedgerPageState } from "internal/ledger/adapter/next/loadNoLedgerPageState";
import { NoLedgerPageTemplate } from "templates/ledgers/NoLedgerPage";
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
import { NewTransactionStepFlow } from "templates/transactions/NewTransactionStepFlow";
import { TransactionPermissionDenied } from "templates/transactions/TransactionFormPage";
import { NewTransactionVisualFrame } from "templates/transactions/NewTransactionVisualFrame";

export default async function TransactionsNewPage({
  searchParams,
}: {
  searchParams: Promise<NewTransactionEntrySearchParams & { editId?: string }>;
}) {
  const noLedger = await loadNoLedgerPageState();

  if (noLedger) {
    const method = resolveNewTransactionEntry(await searchParams);

    return (
      <NoLedgerPageTemplate
        {...noLedgerMessages.pages.transactionNew}
        {...noLedger}
        title={
          method === "transfer"
            ? flowMessages.transferTitle
            : flowMessages.title
        }
      />
    );
  }

  const params = await searchParams;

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
    <NewTransactionVisualFrame>
      <TransactionIncomeLinksProvider value={incomeLinksValue}>
        <ReceiptCreationProvider data={receiptCreation}>
          <NewTransactionStepFlow
            action={createTransaction}
            accountOptions={view.accountOptions}
            addPresetsAction={addMerchantPresets}
            categoryOptions={view.categoryOptions}
            frequentMerchants={frequentMerchants}
            initialMethod={
              loadedView.offsetEntry
                ? "merchant"
                : resolveNewTransactionEntry(params)
            }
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
