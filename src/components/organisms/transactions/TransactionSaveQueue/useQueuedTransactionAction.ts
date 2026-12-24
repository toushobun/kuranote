"use client";

import { RedirectType, useRouter } from "next/navigation";
import type { PrefetchKind } from "next/dist/client/components/router-reducer/router-reducer-types";
import { useCallback, useEffect } from "react";

import { routePaths, transactionReturnToField } from "config/paths";
import { saveAndLeaveField } from "config/unsavedChanges";
import {
  createErrorState,
  redirectAfterGuardedSave,
} from "internal/shared/adapter/next/actionState";
import {
  previewQueuedTransactionSave,
  type QueuedTransactionOperation,
} from "internal/transaction/adapter/next/queuedTransactionOperation";
import type {
  TransactionActionState,
  TransactionStateAction,
} from "types/transactions";
import {
  buildPendingTransactionItem,
  type PendingTransactionLookups,
} from "utils/transactionSaveQueue/pendingTransactionItem";

import { useTransactionSaveQueue } from "./TransactionSaveQueueProvider";

/** 表单里要上传的字段；照片等文件已在选图时上传，只留文字字段。 */
function toQueuedFields(formData: FormData): [string, string][] {
  const fields: [string, string][] = [];
  for (const [name, value] of formData.entries()) {
    if (name !== saveAndLeaveField && typeof value === "string") {
      fields.push([name, value]);
    }
  }
  return fields;
}

/**
 * 记账保存秒完成（#1270）：校验通过后把保存放进本地队列，立刻跳回列表，上传在后台进行。
 * 没有队列或写入手机存储失败时，退回原来的直接保存（fallbackAction）。
 */
export function useQueuedTransactionAction(
  operation: QueuedTransactionOperation,
  fallbackAction: TransactionStateAction,
  lookups?: PendingTransactionLookups,
  /** 改完重新保存时，新的保存放进队列后删掉被拒绝的那一笔。 */
  replaceEntryId?: string | null,
  /**
   * 保存后回到的页面（从定期记账「待记账」打开时回定期记账 #1350；从搜索结果等点进记录页时回原页面 #1373）。
   * 不传时回明细页；不走队列直接保存时，服务端按原来的规则跳转。
   */
  returnTo?: string | null,
): TransactionStateAction {
  const successHref = returnTo ?? routePaths.transactions;
  const context = useTransactionSaveQueue();
  const router = useRouter();
  const queued = Boolean(context?.ledgerId);

  // 保存后回到的明细页先完整预读：点保存时不用等服务器，直接用预读的页面
  // 加上本地待上传的记录显示；预读过期时重新读取。
  useEffect(() => {
    if (!queued) return;
    let active = true;
    const prefetch = () => {
      if (!active) return;
      router.prefetch(successHref, {
        kind: "full" as PrefetchKind,
        onInvalidate: prefetch,
      });
    };
    prefetch();
    return () => {
      active = false;
    };
  }, [queued, router, successHref]);

  return useCallback(
    async (previousState, formData): Promise<TransactionActionState> => {
      if (!context?.ledgerId) {
        if (returnTo) formData.set(transactionReturnToField, returnTo);
        return fallbackAction(previousState, formData);
      }
      const preview = previewQueuedTransactionSave(operation, formData);
      if (!preview.ok) return createErrorState(preview.error);

      const id = crypto.randomUUID();
      const createdAt = Date.now();
      try {
        await context.queue.enqueue({
          attempts: 0,
          createdAt,
          error: null,
          fields: toQueuedFields(formData),
          id,
          ledgerId: context.ledgerId,
          operation,
          previewItem:
            preview.values && lookups
              ? buildPendingTransactionItem({
                  createdAt,
                  id,
                  lookups,
                  values: preview.values,
                })
              : null,
          status: "pending",
          targetRecordId: preview.targetRecordId,
        });
      } catch {
        if (returnTo) formData.set(transactionReturnToField, returnTo);
        return fallbackAction(previousState, formData);
      }
      if (replaceEntryId) await context.queue.discard(replaceEntryId);
      context.notifySaved({ id, operation });
      // 与服务端保存成功后一样：保存并退出时返回成功，否则跳回列表（未保存守卫识别为离开）。
      return redirectAfterGuardedSave(formData, successHref, RedirectType.push);
    },
    [
      context,
      fallbackAction,
      lookups,
      operation,
      replaceEntryId,
      returnTo,
      successHref,
    ],
  );
}
