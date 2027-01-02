"use client";

import Box from "@mui/material/Box";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { translate } from "i18n/translate";
import { pageCacheStore } from "lib/pageCache/pageCacheStore";
import { ConfirmationDialog } from "molecules/ui/OperationFeedbackDialogs";
import type { ServerAction } from "types/actions";
import { getUnsyncedQueueItems } from "utils/transactionSaveQueue/queueSelectors";

import {
  useTransactionSaveQueue,
  useTransactionSaveQueueItems,
} from "./TransactionSaveQueueProvider";

/**
 * 退出登录表单（#1270）：还有没上传的记录时先确认；退出前清空本机队列，
 * 避免换账号登录后把上一个账号的保存传上去；页面本地缓存也一起清空。
 */
export function LogoutWithPendingUploadsForm({
  action,
  children,
  confirmLabel,
}: {
  action: ServerAction;
  children: ReactNode;
  confirmLabel: string;
}) {
  const queue = useTransactionSaveQueue()?.queue ?? null;
  const unsyncedCount = getUnsyncedQueueItems(
    useTransactionSaveQueueItems(),
  ).length;
  const formRef = useRef<HTMLFormElement>(null);
  const clearedRef = useRef(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  async function clearAndSubmit() {
    await queue?.clear();
    // 本地缓存的页面数据也一起清掉（#1171），换账号登录后不会先看到上一个账号的内容。
    await pageCacheStore.clear();
    clearedRef.current = true;
    formRef.current?.requestSubmit();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (clearedRef.current) return;
    event.preventDefault();
    if (queue && unsyncedCount > 0) setIsConfirmOpen(true);
    else void clearAndSubmit();
  }

  return (
    <>
      <Box
        action={action}
        component="form"
        onSubmit={handleSubmit}
        ref={formRef}
        sx={{ m: 0 }}
      >
        {children}
      </Box>
      <ConfirmationDialog
        confirmColor="error"
        confirmLabel={confirmLabel}
        description={translate("transactionSaveQueue.logoutWarning", {
          count: String(unsyncedCount),
        })}
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={() => {
          setIsConfirmOpen(false);
          void clearAndSubmit();
        }}
        open={isConfirmOpen}
        title={translate("transactionSaveQueue.logoutDialogTitle")}
      />
    </>
  );
}
