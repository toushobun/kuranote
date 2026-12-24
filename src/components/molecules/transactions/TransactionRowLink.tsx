"use client";

import { useId, useRef, useState } from "react";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";

import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { listRowSwipeMessages } from "config/listSelectionMessages";
import { transactionAttachmentMessages as m } from "config/transactionAttachmentMessages";
import { loadReceiptPhotos } from "utils/transactionAttachmentClient";
import {
  BackLayerScope,
  transactionBackLayerLevels,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { TransactionRow } from "molecules/transactions/TransactionRow";
import { SwipeActionRow } from "molecules/ui/SwipeActionRow/SwipeActionRow";
import { SelectableRow } from "organisms/listSelection/SelectableRow";
import { useListRowDeleteActions } from "organisms/listSelection/useListRowDelete";
import { useSelectableItem } from "organisms/listSelection/useListSelection";
import { ReceiptPhotoViewer } from "organisms/transactions/ReceiptParts/ReceiptPhotoViewer";
import type { ReceiptPhotoPreview } from "organisms/transactions/ReceiptParts/ReceiptPhotoViewer";
import { userThemeCardBorder } from "theme/userThemeCardSx";
import type { TransactionRowItem } from "types/transactions";

type TransactionRowLinkProps = {
  /** 左滑「复制」打开的记一笔地址（#1387）；不能复制的记录不传。 */
  copyHref?: string;
  href: string;
  item: TransactionRowItem;
  showDivider?: boolean;
};

/**
 * 有照片时使用独立的绝对定位链接和 IconButton 兄弟节点，
 * 不在 <a> 里面嵌套 <button>。44px 点击区域不增加列表行高。
 */
export function TransactionRowLink({
  copyHref,
  href,
  item,
  showDivider = false,
}: TransactionRowLinkProps) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<ReceiptPhotoPreview[]>([]);
  const photoRequest = useRef(0);
  const labelId = useId();
  const linkLabelIds = {
    merchant: `${labelId}-merchant`,
    amount: `${labelId}-amount`,
  };
  const rowLabel = `${labelId} ${linkLabelIds.merchant} ${linkLabelIds.amount}`;
  // 还在上传的记录不能多选删除。
  const selectable = useSelectableItem(item.id, !item.uploadStatus);
  const deleteActions = useListRowDeleteActions(item.id, !item.uploadStatus);
  // 能左滑操作的列表里（明细、搜索结果），「复制」排在「删除」前面。
  const swipeActions =
    deleteActions.length > 0 && copyHref
      ? [
          {
            key: "copy",
            label: listRowSwipeMessages.copy,
            href: copyHref,
            // 从「复制」按钮圆形展开记一笔，关闭时缩回这里（#1383）。
            reveal: true,
            tone: "neutral" as const,
          },
          ...deleteActions,
        ]
      : deleteActions;
  const ledgerId = item.attachmentLedgerId;
  const hasPhotos =
    Boolean(ledgerId) &&
    item.type !== "transfer" &&
    item.type !== "balance_adjustment" &&
    (item.attachmentCount ?? 0) > 0;

  const rowSx = [
    transactionRowLinkSx,
    showDivider && { borderBottom: userThemeCardBorder },
  ];

  async function openPhotoViewer() {
    if (!ledgerId) return;
    const request = ++photoRequest.current;
    setPhotos([]);
    setLoadError(null);
    setViewerOpen(true);
    setLoading(true);
    try {
      const urls = await loadReceiptPhotos(ledgerId, item.id);
      if (request === photoRequest.current) setPhotos(urls);
    } catch (caught) {
      if (request === photoRequest.current) {
        setLoadError(caught instanceof Error ? caught.message : m.loadFailed);
      }
    } finally {
      if (request === photoRequest.current) setLoading(false);
    }
  }

  function closePhotoViewer() {
    // 关闭后废弃正在进行的读取，避免过期结果污染下一次预览。
    photoRequest.current += 1;
    setViewerOpen(false);
    setLoading(false);
  }

  if (selectable?.active) {
    return (
      <SelectableRow
        onToggle={selectable.toggle}
        selected={selectable.selected}
        sx={rowSx}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <TransactionRow item={item} showAccount showTime />
        </Box>
      </SelectableRow>
    );
  }

  if (!hasPhotos) {
    return (
      <SwipeActionRow actions={swipeActions}>
        <NavigationFeedbackLink
          href={href}
          onLongPress={selectable?.enter}
          sx={rowSx}
        >
          <TransactionRow item={item} showAccount showTime />
        </NavigationFeedbackLink>
      </SwipeActionRow>
    );
  }

  return (
    <SwipeActionRow actions={swipeActions}>
      <Box
        sx={[
          // isolation：行内的叠放层级（整行链接 1、照片按钮 2）只在这一行里比较，
          // 不会盖到列表上吸顶的月份标题。
          { isolation: "isolate", position: "relative" },
          showDivider && { borderBottom: userThemeCardBorder },
        ]}
      >
        <span id={labelId} hidden>
          {m.enterRecord}
        </span>
        <NavigationFeedbackLink
          aria-labelledby={rowLabel}
          href={href}
          onLongPress={selectable?.enter}
          sx={{
            ...transactionRowLinkSx,
            position: "absolute",
            inset: 0,
            zIndex: 1,
          }}
        />
        <TransactionRow
          item={item}
          linkLabelIds={linkLabelIds}
          showAccount
          showTime
          photoAction={
            <IconButton
              aria-label={m.photoPreview}
              onClick={() => void openPhotoViewer()}
              sx={{
                position: "relative",
                zIndex: 2,
                flexShrink: 0,
                height: 44,
                width: 44,
                my: "-14px",
                color: "text.secondary",
                p: 0,
              }}
            >
              <ImageOutlinedIcon sx={{ fontSize: 14 }} />
            </IconButton>
          }
        />
        <BackLayerScope level={transactionBackLayerLevels.pageOverlay}>
          <ReceiptPhotoViewer
            photos={photos}
            loading={loading}
            loadError={loadError}
            open={viewerOpen}
            onClose={closePhotoViewer}
          />
        </BackLayerScope>
      </Box>
    </SwipeActionRow>
  );
}

const transactionRowLinkSx = {
  color: "inherit",
  display: "block",
  textAlign: "left",
  width: "100%",
  textDecoration: "none",
};
