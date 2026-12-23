"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import {
  routePaths,
  transactionCopyHref,
  transactionEditHref,
} from "config/paths";
import { getTransactionReturnTo } from "lib/navigation/transactionReturnTo";
import { MissingExchangeRateNote } from "molecules/transactions/MissingExchangeRateNote/MissingExchangeRateNote";
import { TransactionRowLink } from "molecules/transactions/TransactionRowLink";
import { userThemeCardBorder } from "theme/userThemeCardSx";
import type {
  TransactionDateGroup,
  TransactionRowItem,
} from "types/transactions";
import { getCurrencySymbol } from "utils/currency";
import {
  formatDateLabel,
  formatNumber,
  getDateLabelRefreshDelayMs,
} from "utils/transactions";

type TransactionGroupListProps = {
  groups: TransactionDateGroup[];
  showSummary?: boolean;
};

export function TransactionGroupList({
  groups,
  showSummary = true,
}: TransactionGroupListProps) {
  useDateGroupLabelRefresh();
  const returnTo = useTransactionListReturnTo();

  return (
    <Stack sx={{ gap: 0 }}>
      {groups.map((group, groupIndex) => (
        <Stack key={group.date} spacing={0.55}>
          {groupIndex > 0 ? (
            <Box aria-hidden="true" sx={{ borderTop: userThemeCardBorder }} />
          ) : null}

          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Stack
              direction="row"
              spacing={1.1}
              sx={{ alignItems: "center", flex: 1, minWidth: 0 }}
            >
              <Typography
                sx={{ color: "text.primary", fontSize: 15, fontWeight: 700 }}
              >
                {formatDateLabel(group.date)}
              </Typography>
              <Box
                sx={{
                  bgcolor: "var(--user-theme-card-border)",
                  flex: 1,
                  height: 1,
                }}
              />
            </Stack>
            {showSummary ? (
              <Typography
                sx={{
                  color: "text.secondary",
                  fontSize: 12,
                  fontWeight: 900,
                }}
              >
                {getGroupSummaryText(group)}
              </Typography>
            ) : null}
          </Stack>
          {showSummary ? (
            <MissingExchangeRateNote
              missingRateCount={group.summary.missingRateCount}
            />
          ) : null}

          <Box>
            {group.items.map((item, itemIndex) => (
              <TransactionRowLink
                copyHref={copyHrefFor(item, returnTo)}
                href={
                  item.uploadStatus
                    ? routePaths.settingsPendingUploads
                    : transactionEditHref(item.id, returnTo)
                }
                item={item}
                key={item.id}
                showDivider={itemIndex < group.items.length - 1}
              />
            ))}
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}

/** 左滑「复制」（#1387）：还在上传的记录与余额调整不能复制。 */
function copyHrefFor(item: TransactionRowItem, returnTo: string | null) {
  if (item.uploadStatus || item.type === "balance_adjustment") return undefined;
  return transactionCopyHref({
    method: item.type === "transfer" ? "transfer" : "merchant",
    recordId: item.id,
    returnTo,
  });
}

/** 记录页「返回」回到当前的明细 / 搜索结果（含筛选与搜索词，#1279）。 */
function useTransactionListReturnTo() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  if (!pathname) return null;
  const query = searchParams?.toString();
  return getTransactionReturnTo(query ? `${pathname}?${query}` : pathname);
}

function useDateGroupLabelRefresh() {
  const [, setRefreshKey] = useState(0);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const scheduleNextRefresh = () => {
      timeoutId = setTimeout(() => {
        setRefreshKey((current) => current + 1);
        scheduleNextRefresh();
      }, getDateLabelRefreshDelayMs(new Date()));
    };

    scheduleNextRefresh();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);
}

function getGroupSummaryText(group: TransactionDateGroup) {
  const expense = Number(group.summary.expense);
  const income = Number(group.summary.income);
  const currencySymbol = getCurrencySymbol(group.summary.currency);

  if (income > 0 && expense > 0) {
    return `收入 ${currencySymbol}${formatNumber(group.summary.income, group.summary.currency)} / 支出 ${currencySymbol}${formatNumber(
      group.summary.expense,
      group.summary.currency,
    )} / 合计 ${formatSignedAmount(group.summary.balance, group.summary.currency)}`;
  }

  if (expense > 0) {
    return `支出 ${currencySymbol}${formatNumber(group.summary.expense, group.summary.currency)}`;
  }

  if (income > 0) {
    return `收入 ${currencySymbol}${formatNumber(group.summary.income, group.summary.currency)}`;
  }

  return `合计 ${formatSignedAmount(group.summary.balance, group.summary.currency)}`;
}

function formatSignedAmount(amount: string, currency: string) {
  const currencySymbol = getCurrencySymbol(currency);
  const value = Number(amount);

  if (!Number.isFinite(value))
    return `${currencySymbol}${formatNumber(amount, currency)}`;
  if (value === 0) return `${currencySymbol}0`;

  const sign = value > 0 ? "+" : "-";
  return `${sign}${currencySymbol}${formatNumber(String(Math.abs(value)), currency)}`;
}
