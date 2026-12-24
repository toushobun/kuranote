"use server";

import { redirect } from "next/navigation";

import {
  transactionResultValues,
  transactionReturnToField,
  transactionsMonthHref,
  transactionsResultHref,
} from "config/paths";
import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { redirectAfterGuardedSave } from "internal/shared/adapter/next/actionState";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { markRecurringOccurrenceFromForm } from "internal/recurring/adapter/next/recurringOccurrenceFields";
import { getTransactionReturnTo } from "lib/navigation/transactionReturnTo";
import { revalidateTransactionMutation } from "internal/transaction/adapter/next/revalidate";
import {
  performCreateTransaction,
  performSaveEditTransaction,
  performUpdateBalanceAdjustment,
  performVoidTransaction,
  performVoidTransactions,
  type TransactionWriteContext,
} from "internal/transaction/adapter/next/transactionWrites";
import type {
  TransactionActionState,
  TransactionBatchVoidActionState,
} from "types/transactions";

async function getWriteContext(): Promise<TransactionWriteContext> {
  const { currentLedger } = await requireCurrentUserAndLedger();
  const dependencies = await createServerRequestDependencies();
  return {
    currentLedger,
    transaction: createRequestContainer(dependencies).transaction,
  };
}

/** 从搜索结果等页面点进记录页时（表单带 returnTo，#1373），保存 / 删除后回到原页面。 */
function returnToHref(formData: FormData) {
  return getTransactionReturnTo(formData.get(transactionReturnToField));
}

function updatedHref(transactionAt: string) {
  return transactionsMonthHref(
    transactionAt.slice(0, 7),
    transactionResultValues.updated,
  );
}

export async function createTransaction(
  _previousState: TransactionActionState,
  formData: FormData,
): Promise<TransactionActionState> {
  const outcome = await performCreateTransaction(formData, getWriteContext);
  if (!outcome.ok) return outcome.state;
  await markRecurringOccurrenceFromForm(formData, outcome.transactionRecordId);
  revalidateTransactionMutation();
  return redirectAfterGuardedSave(
    formData,
    transactionsMonthHref(
      outcome.transactionAt.slice(0, 7),
      transactionResultValues.created,
    ),
  );
}

export async function saveEditTransaction(
  _previousState: TransactionActionState,
  formData: FormData,
): Promise<TransactionActionState> {
  const outcome = await performSaveEditTransaction(formData, getWriteContext);
  if (!outcome.ok) return outcome.state;
  revalidateTransactionMutation();
  return redirectAfterGuardedSave(
    formData,
    returnToHref(formData) ?? updatedHref(outcome.transactionAt),
  );
}

export async function voidTransaction(
  _previousState: TransactionActionState,
  formData: FormData,
): Promise<TransactionActionState> {
  const outcome = await performVoidTransaction(formData, getWriteContext);
  if (!outcome.ok) return outcome.state;
  revalidateTransactionMutation();
  redirect(
    returnToHref(formData) ??
      transactionsResultHref(transactionResultValues.deleted),
  );
}

/** 明细多选后批量删除（#1327）：留在原页面，由页面刷新列表。 */
export async function voidTransactions(
  transactionRecordIds: string[],
): Promise<TransactionBatchVoidActionState> {
  const state = await performVoidTransactions(
    transactionRecordIds,
    getWriteContext,
  );
  if (state.summary && state.summary.deletedCount > 0) {
    revalidateTransactionMutation();
  }
  return state;
}

export async function updateBalanceAdjustmentTransaction(
  _previousState: TransactionActionState,
  formData: FormData,
): Promise<TransactionActionState> {
  const outcome = await performUpdateBalanceAdjustment(
    formData,
    getWriteContext,
  );
  if (!outcome.ok) return outcome.state;
  revalidateTransactionMutation();
  return redirectAfterGuardedSave(
    formData,
    returnToHref(formData) ?? updatedHref(outcome.transactionAt),
  );
}
