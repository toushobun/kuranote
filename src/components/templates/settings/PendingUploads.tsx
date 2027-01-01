"use client";

import CloudQueueRoundedIcon from "@mui/icons-material/CloudQueueRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import ErrorRoundedIcon from "@mui/icons-material/ErrorRounded";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";

import { DataItemCard } from "atoms/ui/DataItemCard";
import {
  pendingUploadsHref,
  routePaths,
  transactionEditHref,
  transactionsNewEntryHref,
} from "config/paths";
import { translate } from "i18n/translate";
import { TransactionRow } from "molecules/transactions/TransactionRow";
import { EmptyState } from "molecules/ui/EmptyState";
import { ConfirmationDialog } from "molecules/ui/OperationFeedbackDialogs";
import {
  useTransactionSaveQueue,
  useTransactionSaveQueueItems,
} from "organisms/transactions/TransactionSaveQueue/TransactionSaveQueueProvider";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { getUnsyncedQueueItems } from "utils/transactionSaveQueue/queueSelectors";
import type { TransactionSaveQueueItem } from "utils/transactionSaveQueue/types";

/**
 * 「待上传」页（#1270）：服务器拒绝的保存在上，等待自动上传的在下。
 * returnTo：从列表点进来时返回的页面（#1279），没有时回「我的」。
 */
export function PendingUploadsTemplate({
  returnTo = null,
}: {
  returnTo?: string | null;
}) {
  const queue = useTransactionSaveQueue()?.queue ?? null;
  const items = getUnsyncedQueueItems(useTransactionSaveQueueItems());
  const isOnline = useOnlineStatus();
  const [discardTarget, setDiscardTarget] = useState<string | null>(null);
  const rejected = items.filter((item) => item.status === "rejected");
  const waiting = items.filter((item) => item.status === "pending");

  const renderCard = (item: TransactionSaveQueueItem) => (
    <PendingUploadCard
      isOnline={isOnline}
      item={item}
      key={item.id}
      pageHref={pendingUploadsHref(returnTo)}
      onDiscard={() => setDiscardTarget(item.id)}
      onRetry={() => void queue?.retryNow(item.id)}
    />
  );

  return (
    <SettingsPageLayout
      stickyHeader
      back={
        returnTo
          ? { href: returnTo, label: translate("transactionSaveQueue.back") }
          : {
              href: routePaths.settings,
              label: translate("transactionSaveQueue.backToSettings"),
            }
      }
      title={translate("transactionSaveQueue.pageTitle")}
    >
      {items.length === 0 ? (
        <EmptyState title={translate("transactionSaveQueue.pageEmpty")} />
      ) : (
        <Stack spacing={2.5}>
          {rejected.length > 0 ? (
            <PendingUploadSection
              title={translate("transactionSaveQueue.needsActionSection")}
            >
              {rejected.map(renderCard)}
            </PendingUploadSection>
          ) : null}
          {waiting.length > 0 ? (
            <PendingUploadSection
              title={translate("transactionSaveQueue.waitingSection")}
            >
              {waiting.map(renderCard)}
            </PendingUploadSection>
          ) : null}
        </Stack>
      )}
      <ConfirmationDialog
        confirmColor="error"
        confirmLabel={translate("transactionSaveQueue.discard")}
        description={translate("transactionSaveQueue.discardDialogDescription")}
        onCancel={() => setDiscardTarget(null)}
        onConfirm={() => {
          if (discardTarget) void queue?.discard(discardTarget);
          setDiscardTarget(null);
        }}
        open={discardTarget !== null}
        title={translate("transactionSaveQueue.discardDialogTitle")}
      />
    </SettingsPageLayout>
  );
}

function PendingUploadSection({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <Stack component="section" aria-label={title} spacing={1}>
      <Typography sx={{ fontWeight: 800, px: 0.5 }}>{title}</Typography>
      {children}
    </Stack>
  );
}

function getStatus(item: TransactionSaveQueueItem, isOnline: boolean) {
  if (item.status === "rejected") {
    return {
      description: item.error ?? "",
      icon: ErrorRoundedIcon,
      label: translate("transactionSaveQueue.statusRejected"),
      tone: "error",
    } as const;
  }
  if (item.uploading) {
    return {
      description: translate("transactionSaveQueue.uploadingDescription"),
      icon: CloudUploadRoundedIcon,
      label: translate("transactionSaveQueue.statusUploading"),
      tone: "waiting",
    } as const;
  }
  if (!isOnline) {
    return {
      description: translate("transactionSaveQueue.offlineDescription"),
      icon: CloudQueueRoundedIcon,
      label: translate("transactionSaveQueue.statusWaitingNetwork"),
      tone: "waiting",
    } as const;
  }
  return {
    description:
      item.error ?? translate("transactionSaveQueue.retryingDescription"),
    icon: CloudQueueRoundedIcon,
    label: translate("transactionSaveQueue.statusRetrying"),
    tone: "waiting",
  } as const;
}

function PendingUploadCard({
  isOnline,
  item,
  onDiscard,
  onRetry,
  pageHref,
}: {
  isOnline: boolean;
  item: TransactionSaveQueueItem;
  onDiscard: () => void;
  onRetry: () => void;
  /** 本页网址（含返回目标），打开记录后返回这里。 */
  pageHref: string;
}) {
  const status = getStatus(item, isOnline);
  const StatusIcon = status.icon;
  const resaveHref = getResaveHref(item);
  return (
    <DataItemCard disablePadding sx={{ overflow: "hidden" }}>
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", px: 1.75, pt: 1.5 }}
      >
        <Chip
          label={translate(
            `transactionSaveQueue.operationLabels.${item.operation}`,
          )}
          size="small"
          sx={{ fontWeight: 700 }}
          variant="outlined"
        />
        <Typography
          component="span"
          sx={{
            alignItems: "center",
            color: status.tone === "error" ? "error.main" : "text.secondary",
            display: "flex",
            fontSize: 13,
            fontWeight: 700,
            gap: 0.5,
          }}
        >
          <StatusIcon sx={{ fontSize: 16 }} />
          {status.label}
        </Typography>
      </Stack>
      {item.previewItem ? (
        <TransactionRow item={item.previewItem} showAccount showTime />
      ) : (
        <Typography
          color="textSecondary"
          sx={{ px: 1.75, py: 1.25 }}
          variant="body2"
        >
          {translate("transactionSaveQueue.noPreview")}
        </Typography>
      )}
      <Divider />
      <Stack spacing={1.25} sx={{ p: 1.75 }}>
        <Typography color="textSecondary" variant="body2">
          {status.description}
        </Typography>
        <Stack direction="row" spacing={1}>
          {resaveHref ? (
            <Button
              component={Link}
              fullWidth
              href={resaveHref}
              variant="contained"
            >
              {translate("transactionSaveQueue.editAndResave")}
            </Button>
          ) : (
            <Button
              disabled={item.uploading}
              fullWidth
              onClick={onRetry}
              variant={status.tone === "error" ? "contained" : "outlined"}
            >
              {translate("transactionSaveQueue.retryNow")}
            </Button>
          )}
          {item.status === "rejected" && item.targetRecordId ? (
            <Button
              component={Link}
              fullWidth
              href={transactionEditHref(item.targetRecordId, pageHref)}
              variant="outlined"
            >
              {translate("transactionSaveQueue.openRecord")}
            </Button>
          ) : null}
          <Button
            color="error"
            disabled={item.uploading}
            fullWidth
            onClick={onDiscard}
            variant="outlined"
          >
            {translate("transactionSaveQueue.discard")}
          </Button>
        </Stack>
      </Stack>
    </DataItemCard>
  );
}

/** 被拒绝的新增：带着原内容回到记一笔，改完再存。 */
function getResaveHref(item: TransactionSaveQueueItem) {
  if (item.status !== "rejected" || item.operation !== "create") return null;
  const isTransfer = item.fields.some(
    ([name, value]) => name === "type" && value === "transfer",
  );
  return transactionsNewEntryHref({
    method: isTransfer ? "transfer" : "merchant",
    retryRequestId: item.id,
  });
}

function subscribeOnlineStatus(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

function useOnlineStatus() {
  return useSyncExternalStore(
    subscribeOnlineStatus,
    () => navigator.onLine,
    () => true,
  );
}
