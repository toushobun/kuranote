"use client";

import Link from "next/link";
import { useActionState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckRounded from "@mui/icons-material/CheckRounded";
import UndoRounded from "@mui/icons-material/UndoRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import { ActionButton } from "components/atoms/ui/ActionButton/ActionButton";
import { routePaths } from "config/paths";
import { offsetEntryMessages } from "config/transactionStepFlowMessages";
import {
  calculateRemainingOffsetMinorUnits,
  formatRefundMinorUnits,
  toRefundMinorUnits,
  toSignedBusinessNetMinorUnits,
} from "internal/transaction/util/refundAllocation";
import type { TransactionStateAction } from "types/transactions";
import { formatStepCurrencyAmount } from "../transactionStepFlowFormat";
import { receiptSectionSx } from "../ReceiptParts/receiptStyles";
import type { TransactionFormInitialValues } from "../TransactionForm/TransactionForm.types";

type ManualSettlementRow = {
  item: TransactionFormInitialValues["items"][number];
  isManuallySettled: boolean;
  remainingAmount: string;
};

const noManualSettlementAction: TransactionStateAction = async (state) => state;

function getManualSettlementRow(
  item: TransactionFormInitialValues["items"][number],
): ManualSettlementRow | null {
  const refundedUnits = toRefundMinorUnits(item.refundedAmount ?? "0");
  const reimbursementUnits = toRefundMinorUnits(
    item.reimbursementAmount ?? "0",
  );
  const hasOffset =
    (refundedUnits ?? BigInt(0)) + (reimbursementUnits ?? BigInt(0)) >
    BigInt(0);
  if (!hasOffset) return null;

  const calculatedRemaining = calculateRemainingOffsetMinorUnits(
    item.amount,
    item.refundedAmount ?? "0",
    item.reimbursementAmount ?? "0",
  );
  const remainingAmount =
    item.remainingOffsetAmount ??
    formatRefundMinorUnits(calculatedRemaining ?? BigInt(0));
  const remainingUnits = toSignedBusinessNetMinorUnits(remainingAmount);
  const isManuallySettled = item.manuallySettled === true;

  if (
    !isManuallySettled &&
    (remainingUnits === null || remainingUnits <= BigInt(0))
  ) {
    return null;
  }

  return { item, isManuallySettled, remainingAmount };
}

function ManualSettlementControl({
  row,
  currency,
  canWriteTransactions,
  action,
  transactionRecordId,
}: {
  row: ManualSettlementRow;
  currency?: string;
  canWriteTransactions: boolean;
  action?: TransactionStateAction;
  transactionRecordId: string;
}) {
  const [state, formAction, pending] = useActionState(
    action ?? noManualSettlementAction,
    {},
  );
  const remainingLabel = currency
    ? formatStepCurrencyAmount(row.remainingAmount, currency)
    : row.remainingAmount;

  return (
    <Stack spacing={0.5}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ minHeight: 36, gap: 1 }}
      >
        <Typography variant="caption" color="textSecondary">
          {row.isManuallySettled
            ? offsetEntryMessages.manuallySettled
            : offsetEntryMessages.remainingToSettle(remainingLabel)}
        </Typography>
        {canWriteTransactions && action && (
          <form action={formAction}>
            <input
              name="transactionRecordId"
              type="hidden"
              value={transactionRecordId}
            />
            <input
              name="transactionItemId"
              type="hidden"
              value={row.item.id ?? ""}
            />
            <input
              name="manuallySettled"
              type="hidden"
              value={row.isManuallySettled ? "false" : "true"}
            />
            <ActionButton
              type="submit"
              size="small"
              variant={row.isManuallySettled ? "text" : "outlined"}
              startIcon={
                row.isManuallySettled ? undefined : (
                  <CheckRounded fontSize="small" />
                )
              }
              pending={pending}
              pendingLabel={
                row.isManuallySettled
                  ? offsetEntryMessages.cancelingManualSettle
                  : offsetEntryMessages.manualSettling
              }
            >
              {row.isManuallySettled
                ? offsetEntryMessages.cancelManualSettle
                : offsetEntryMessages.manualSettle}
            </ActionButton>
          </form>
        )}
      </Stack>
      {state.error && (
        <Typography variant="caption" color="error">
          {state.error}
        </Typography>
      )}
    </Stack>
  );
}

export function TransactionOffsetActions({
  initialValues,
  canWriteTransactions,
  transactionItemSpecialStatusEnabled,
  manualSettlementAction,
  currency,
}: {
  initialValues: Omit<TransactionFormInitialValues, "type"> & {
    type:
      | TransactionFormInitialValues["type"]
      | "transfer"
      | "balance_adjustment";
  };
  canWriteTransactions: boolean;
  transactionItemSpecialStatusEnabled: boolean;
  manualSettlementAction?: TransactionStateAction;
  currency?: string;
}) {
  if (
    initialValues.type !== "expense" ||
    !initialValues.transactionRecordId
  ) {
    return null;
  }

  const manualRows = initialValues.items.flatMap((item) => {
    const row = getManualSettlementRow(item);
    return row ? [row] : [];
  });
  const canCreateOffsets =
    canWriteTransactions && transactionItemSpecialStatusEnabled;
  if (manualRows.length === 0 && !canCreateOffsets) return null;

  const pending = initialValues.items.some(
    (item) => item.specialStatus === "pendingReimbursement",
  );
  const href = (kind: "refund" | "reimbursement") =>
    `${routePaths.transactions}/new?${kind}From=${encodeURIComponent(initialValues.transactionRecordId!)}`;

  return (
    <Stack spacing={1} sx={receiptSectionSx}>
      {manualRows.map((row) => (
        <ManualSettlementControl
          key={row.item.id}
          row={row}
          currency={currency}
          canWriteTransactions={canWriteTransactions}
          action={manualSettlementAction}
          transactionRecordId={initialValues.transactionRecordId!}
        />
      ))}
      {canCreateOffsets && (
        <Stack direction="row" sx={{ justifyContent: "space-around" }}>
          <Button
            component={Link}
            href={href("refund")}
            startIcon={<UndoRounded />}
            fullWidth
          >
            {offsetEntryMessages.refund}
          </Button>
          {pending && (
            <Button
              component={Link}
              href={href("reimbursement")}
              startIcon={<ReceiptLongRounded />}
              fullWidth
            >
              {offsetEntryMessages.reimbursement}
            </Button>
          )}
        </Stack>
      )}
    </Stack>
  );
}
