"use server";

import { redirect } from "next/navigation";

import {
  transactionResultValues,
  transactionsMonthHref,
  transactionsResultHref,
} from "config/paths";
import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { redirectAfterGuardedSave } from "internal/shared/adapter/next/actionState";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { markRecurringOccurrenceFromForm } from "internal/recurring/adapter/next/recurringOccurrenceFields";
import { revalidateTransactionMutation } from "internal/transaction/adapter/next/revalidate";
import {
  performCreateTransaction,
  performSaveEditTransaction,
  performUpdateBalanceAdjustment,
  performVoidTransaction,
  type TransactionWriteContext,
} from "internal/transaction/adapter/next/transactionWrites";
import type { TransactionActionState } from "types/transactions";

async function getWriteContext(): Promise<TransactionWriteContext> {
  const { currentLedger } = await requireCurrentUserAndLedger();
  const dependencies = await createServerRequestDependencies();
  return {
    currentLedger,
    transaction: createRequestContainer(dependencies).transaction,
  };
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
  return redirectAfterGuardedSave(formData, updatedHref(outcome.transactionAt));
}

export async function voidTransaction(
  _previousState: TransactionActionState,
  formData: FormData,
): Promise<TransactionActionState> {
  const outcome = await performVoidTransaction(formData, getWriteContext);
  if (!outcome.ok) return outcome.state;
  revalidateTransactionMutation();
  redirect(transactionsResultHref(transactionResultValues.deleted));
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
  return redirectAfterGuardedSave(formData, updatedHref(outcome.transactionAt));
}
