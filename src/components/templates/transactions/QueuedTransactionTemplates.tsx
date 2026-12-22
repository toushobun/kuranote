"use client";

import { useMemo, type ComponentProps } from "react";

import { BalanceAdjustmentEditForm } from "organisms/transactions/BalanceAdjustmentEditForm/BalanceAdjustmentEditForm";
import { useReceiptCreation } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import { mergeReceiptOptions } from "organisms/transactions/ReceiptCreationProvider/useReceiptCreationState";
import { useQueuedTransactionAction } from "organisms/transactions/TransactionSaveQueue/useQueuedTransactionAction";
import type { PendingTransactionLookups } from "utils/transactionSaveQueue/pendingTransactionItem";

import { EditTransactionReceiptTemplate } from "./EditTransactionReceipt";
import { NewTransactionStepFlow } from "./NewTransactionStepFlow";
import { EditTransferTransactionTemplate } from "./TransactionFormPage";

const emptyOptions: never[] = [];

/** 记账页当场新建的商家、账户、分类也要能在待上传预览里显示名字。 */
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
  const createdCategories = creation?.categories;
  const createdMerchants = creation?.merchants;
  return useMemo(
    () => ({
      accounts: mergeReceiptOptions(
        [...accounts, ...archivedAccounts],
        createdAccounts,
      ),
      categories: mergeReceiptOptions([...categories], createdCategories),
      merchants: mergeReceiptOptions([...merchants], createdMerchants),
    }),
    [
      accounts,
      archivedAccounts,
      categories,
      createdAccounts,
      createdCategories,
      createdMerchants,
      merchants,
    ],
  );
}

/**
 * 记账保存秒完成（#1270）：以下页面的保存、删除改为放进本地队列后台上传，
 * 其他行为与原组件相同；action / deleteAction 只在队列不可用时直接调用。
 */
export function QueuedNewTransactionStepFlow(
  props: ComponentProps<typeof NewTransactionStepFlow>,
) {
  const lookups = useReceiptLookups({
    accounts: props.accountOptions,
    categories: props.categoryOptions,
    merchants: props.merchantOptions,
  });
  const action = useQueuedTransactionAction("create", props.action, lookups);
  return <NewTransactionStepFlow {...props} action={action} />;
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
  const action = useQueuedTransactionAction("saveEdit", props.action, lookups);
  const deleteAction = useQueuedTransactionAction("void", props.deleteAction);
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
  const action = useQueuedTransactionAction("saveEdit", props.action, lookups);
  const deleteAction = useQueuedTransactionAction("void", props.deleteAction);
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
  const action = useQueuedTransactionAction(
    "updateBalanceAdjustment",
    props.action,
  );
  const deleteAction = useQueuedTransactionAction("void", props.deleteAction);
  return (
    <BalanceAdjustmentEditForm
      {...props}
      action={action}
      deleteAction={deleteAction}
    />
  );
}
