"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
} from "react";

import { routePaths, transactionRetryRequestParam } from "config/paths";
import { recurringOccurrenceFields } from "internal/recurring";
import { previewQueuedTransactionSave } from "internal/transaction/adapter/next/queuedTransactionOperation";

import { BalanceAdjustmentEditForm } from "organisms/transactions/BalanceAdjustmentEditForm/BalanceAdjustmentEditForm";
import { useReceiptCreation } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import { mergeReceiptOptions } from "organisms/transactions/ReceiptCreationProvider/useReceiptCreationState";
import { useTransactionSaveQueue } from "organisms/transactions/TransactionSaveQueue/TransactionSaveQueueProvider";
import { useQueuedTransactionAction } from "organisms/transactions/TransactionSaveQueue/useQueuedTransactionAction";
import type { PendingTransactionLookups } from "utils/transactionSaveQueue/pendingTransactionItem";
import type { TransactionStateAction } from "types/transactions";
import {
  buildTransactionRetryDraft,
  type TransactionRetryDraft,
} from "utils/transactionSaveQueue/retryDraft";

import { EditTransactionReceiptTemplate } from "./EditTransactionReceipt";
import { NewTransactionStepFlow } from "./NewTransactionStepFlow";
import { EditTransferTransactionTemplate } from "./TransactionFormPage";
import { useTransactionReturnTo } from "./useTransactionReturnTo";

const emptyOptions: never[] = [];

/** 记账页当场新建的商家、账户也要能在待上传预览里显示名字。 */
function useReceiptLookups({
  accounts,
  archivedAccounts = emptyOptions,
  categories = emptyOptions,
  merchants = emptyOptions,
}: PendingTransactionLookups & {
  archivedAccounts?: PendingTransactionLookups["accounts"];
}): PendingTransactionLookups {
  const creation = useReceiptCreation();
  const createdAccounts = creation?.accounts;
  const createdMerchants = creation?.merchants;
  return useMemo(
    () => ({
      accounts: mergeReceiptOptions(
        [...accounts, ...archivedAccounts],
        createdAccounts,
      ),
      categories,
      merchants: mergeReceiptOptions([...merchants], createdMerchants),
    }),
    [
      accounts,
      archivedAccounts,
      categories,
      createdAccounts,
      createdMerchants,
      merchants,
    ],
  );
}

/**
 * 记账保存秒完成（#1270）：以下页面的保存、删除改为放进本地队列后台上传，
 * 其他行为与原组件相同；action / deleteAction 只在队列不可用时直接调用。
 */
export function QueuedNewTransactionStepFlow({
  copyDraft,
  recurringOccurrence,
  ...props
}: ComponentProps<typeof NewTransactionStepFlow> & {
  /** 明细左滑「复制」（#1387）：带入原记录的内容。 */
  copyDraft?: TransactionRetryDraft | null;
  /** 从定期记账「待记账」打开（#1350）：带入内容，保存后标记这次已记账并回到定期记账。 */
  recurringOccurrence?: RecurringOccurrenceDraft | null;
}) {
  const router = useRouter();
  const retry = useRetryDraft();
  const lookups = useReceiptLookups({
    accounts: props.accountOptions,
    categories: props.categoryOptions,
    merchants: props.merchantOptions,
  });
  const queuedAction = useQueuedTransactionAction(
    "create",
    props.action,
    lookups,
    retry.draft ? retry.requestId : null,
    recurringOccurrence ? routePaths.recurring : routePaths.transactions,
  );
  const action = useCallback<TransactionStateAction>(
    (state, formData) => {
      if (recurringOccurrence) {
        formData.set(
          recurringOccurrenceFields.entryId,
          recurringOccurrence.entryId,
        );
        formData.set(
          recurringOccurrenceFields.dueDate,
          recurringOccurrence.dueDate,
        );
      }
      return queuedAction(state, formData);
    },
    [queuedAction, recurringOccurrence],
  );
  // 读出要重新保存的内容后再打开小票，初始内容只在打开时读取一次。
  if (!retry.ready) return null;
  return (
    <NewTransactionStepFlow
      {...props}
      action={action}
      onClose={
        recurringOccurrence
          ? () => router.push(routePaths.recurring)
          : props.onClose
      }
      retryDraft={
        retry.draft ?? recurringOccurrence?.draft ?? copyDraft ?? null
      }
    />
  );
}

export type RecurringOccurrenceDraft = {
  draft: TransactionRetryDraft;
  dueDate: string;
  entryId: string;
};

/** 待上传页「修改后重新保存」：从本机队列读出被拒绝的新增（#1270）。 */
function useRetryDraft() {
  const requestId = useSearchParams().get(transactionRetryRequestParam);
  const queue = useTransactionSaveQueue()?.queue ?? null;
  const [loaded, setLoaded] = useState<{
    draft: TransactionRetryDraft | null;
    requestId: string;
  } | null>(null);
  useEffect(() => {
    if (!requestId || !queue) return;
    let active = true;
    void queue.get(requestId).then((entry) => {
      if (!active) return;
      const formData = new FormData();
      for (const [name, value] of entry?.fields ?? []) {
        formData.append(name, value);
      }
      const preview =
        entry?.operation === "create" && entry.status === "rejected"
          ? previewQueuedTransactionSave("create", formData)
          : null;
      setLoaded({
        draft:
          preview?.ok && preview.values
            ? buildTransactionRetryDraft(preview.values)
            : null,
        requestId,
      });
    });
    return () => {
      active = false;
    };
  }, [queue, requestId]);
  const waiting =
    Boolean(requestId && queue) && loaded?.requestId !== requestId;
  return {
    draft: waiting ? null : (loaded?.draft ?? null),
    ready: !waiting,
    requestId,
  };
}

export function QueuedEditTransactionReceiptTemplate(
  props: ComponentProps<typeof EditTransactionReceiptTemplate>,
) {
  const lookups = useReceiptLookups({
    accounts: props.accountOptions,
    archivedAccounts: props.archivedAccountOptions,
    categories: props.categoryOptions,
    merchants: props.merchantOptions,
  });
  const returnTo = useTransactionReturnTo();
  const action = useQueuedTransactionAction(
    "saveEdit",
    props.action,
    lookups,
    null,
    returnTo,
  );
  const deleteAction = useQueuedTransactionAction(
    "void",
    props.deleteAction,
    undefined,
    null,
    returnTo,
  );
  return (
    <EditTransactionReceiptTemplate
      {...props}
      action={action}
      deleteAction={deleteAction}
    />
  );
}

export function QueuedEditTransferTransactionTemplate(
  props: ComponentProps<typeof EditTransferTransactionTemplate>,
) {
  const lookups = useReceiptLookups({
    accounts: props.accountOptions,
    archivedAccounts: props.archivedAccountOptions,
  });
  const returnTo = useTransactionReturnTo();
  const action = useQueuedTransactionAction(
    "saveEdit",
    props.action,
    lookups,
    null,
    returnTo,
  );
  const deleteAction = useQueuedTransactionAction(
    "void",
    props.deleteAction,
    undefined,
    null,
    returnTo,
  );
  return (
    <EditTransferTransactionTemplate
      {...props}
      action={action}
      deleteAction={deleteAction}
    />
  );
}

export function QueuedBalanceAdjustmentEditForm(
  props: ComponentProps<typeof BalanceAdjustmentEditForm>,
) {
  const returnTo = useTransactionReturnTo();
  const action = useQueuedTransactionAction(
    "updateBalanceAdjustment",
    props.action,
    undefined,
    null,
    returnTo,
  );
  const deleteAction = useQueuedTransactionAction(
    "void",
    props.deleteAction,
    undefined,
    null,
    returnTo,
  );
  return (
    <BalanceAdjustmentEditForm
      {...props}
      action={action}
      deleteAction={deleteAction}
    />
  );
}
