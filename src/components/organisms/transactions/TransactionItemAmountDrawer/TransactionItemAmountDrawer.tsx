"use client";
import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { BottomSheetDrawer } from "molecules/ui/BottomSheetDrawer/BottomSheetDrawer";
import { BottomSheetHandle } from "molecules/ui/BottomSheetDrawer/BottomSheetHandle";
import { pickerDrawerBodyWithoutFooterSx } from "molecules/transactions/PickerDrawerHeader/pickerDrawerStyles";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { transactionItemNoteMaxLength } from "config/transactionItemLimits";
import type { MerchantEntrySuggestions } from "internal/transaction";
import { translate } from "i18n/translate";
import { TransactionAmountKeypad } from "organisms/transactions/TransactionAmountKeypad/TransactionAmountKeypad";
import { amountKeypadDrawerSx } from "organisms/transactions/TransactionAmountKeypadLauncher/TransactionAmountKeypadLauncher";
import { designTokens } from "theme/theme";
import { formatMoneyTextForCurrency } from "utils/transactionAmountInput";
import { formatUnsignedCurrencyAmount } from "utils/transactions";

type TransactionItemAmountDrawerProps = {
  open: boolean;
  title: string;
  /** 转账等已提供完整标题的调用方无需自动追加「的金额」。 */
  titleIsComplete?: boolean;
  categoryId?: string;
  currency: string;
  value: string;
  quickAmounts?: MerchantEntrySuggestions["quickAmounts"];
  description?: string;
  /** 传入时在键盘上方显示明细备注，和金额一起点「确定」才写入。 */
  note?: string;
  deleteLabel?: string;
  onDelete?: () => void;
  onConfirm: (value: string, note: string) => void;
  onClose: () => void;
};
/**
 * 小票的金额键盘（明细与多账户付款共用）：键盘里的输入只是草稿，点「确定」才通过 `onConfirm` 写入；
 * 按键、快捷金额、清空都不改外部金额，关闭抽屉即放弃草稿（#943 任务 13）。
 */
export function TransactionItemAmountDrawer({
  open,
  title,
  titleIsComplete = false,
  categoryId,
  currency,
  value,
  quickAmounts = [],
  description,
  note,
  deleteLabel,
  onDelete,
  onConfirm,
  onClose,
}: TransactionItemAmountDrawerProps) {
  useBackLayer(open, onClose);
  const [draft, setDraft] = useState(value);
  const [noteDraft, setNoteDraft] = useState(note ?? "");
  // 键盘每次打开或点快捷金额时重新挂载，从草稿重新开始（清掉未完成的算式）。
  const [revision, setRevision] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(value);
      setNoteDraft(note ?? "");
      setRevision((current) => current + 1);
    }
  }
  function applyQuickAmount(amount: string) {
    setRevision((current) => current + 1);
    setDraft(amount);
  }
  const quick = quickAmounts.find(
    (item) => item.categoryId === categoryId && item.currency === currency,
  );
  // 填入与去重使用按币种格式化的金额，按钮显示再加货币符号与千位分隔符；格式化后与「上次」相同的常用金额不重复显示。
  const lastAmount =
    quick && formatMoneyTextForCurrency(quick.lastAmount, currency);
  const frequentAmounts = quick
    ? [
        ...new Set(
          quick.frequentAmounts.map((amount) =>
            formatMoneyTextForCurrency(amount, currency),
          ),
        ),
      ].filter((amount) => amount !== lastAmount)
    : [];
  const format = (amount: string) =>
    formatUnsignedCurrencyAmount(amount, currency);
  const dialogLabel = titleIsComplete
    ? title
    : translate("transactionStepFlow.flow.amountTitle", { category: title });
  return (
    <BottomSheetDrawer
      open={open}
      onClose={onClose}
      sx={amountKeypadDrawerSx}
      slotProps={{
        paper: {
          role: "dialog",
          "aria-label": dialogLabel,
          sx: {
            borderRadius: `${designTokens.radius.lg}px ${designTokens.radius.lg}px 0 0`,
          },
        },
      }}
    >
      <BottomSheetHandle />
      <Box
        sx={{
          ...pickerDrawerBodyWithoutFooterSx,
          px: 1.5,
          pt: 1.5,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {description && (
          <Typography
            variant="body2"
            color="textSecondary"
            sx={{ px: 1, pb: 1 }}
          >
            {description}
          </Typography>
        )}
        {lastAmount && (
          <Box
            role="group"
            aria-label={translate("transactionStepFlow.flow.quickAmounts")}
            sx={{ display: "flex", gap: 1, overflowX: "auto", py: 1 }}
          >
            <Button
              variant="outlined"
              size="small"
              onClick={() => applyQuickAmount(lastAmount)}
              sx={{ flexShrink: 0 }}
            >
              {translate("transactionStepFlow.flow.lastAmount", {
                amount: format(lastAmount),
              })}
            </Button>
            {frequentAmounts.map((amount) => (
              <Button
                key={amount}
                variant="outlined"
                size="small"
                onClick={() => applyQuickAmount(amount)}
                sx={{ flexShrink: 0 }}
              >
                {format(amount)}
              </Button>
            ))}
          </Box>
        )}
        {note !== undefined && (
          <TextField
            size="small"
            fullWidth
            value={noteDraft}
            onChange={(event) => setNoteDraft(event.target.value)}
            placeholder={translate("transactionStepFlow.flow.addNote")}
            sx={{ px: 0.5, pb: 1 }}
            slotProps={{
              htmlInput: {
                "aria-label": translate("transactionStepFlow.flow.itemNote"),
                maxLength: transactionItemNoteMaxLength,
              },
            }}
          />
        )}
        <TransactionAmountKeypad
          key={`${categoryId}:${currency}:${revision}`}
          currency={currency}
          value={draft}
          onChange={setDraft}
          onConfirm={(amount) => onConfirm(amount, noteDraft.trim())}
          confirmLabel={translate("transactionStepFlow.flow.confirmAmount")}
        />
        {onDelete && deleteLabel && (
          <Button
            variant="text"
            color="error"
            onClick={onDelete}
            sx={{ alignSelf: "center" }}
          >
            {deleteLabel}
          </Button>
        )}
      </Box>
    </BottomSheetDrawer>
  );
}
