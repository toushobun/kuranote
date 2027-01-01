"use client";

import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import WalletOutlinedIcon from "@mui/icons-material/WalletOutlined";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { DataItemCard } from "atoms/ui/DataItemCard";
import { translate } from "i18n/translate";
import { convertLedgerAmount } from "utils/exchangeRate";
import { designTokens } from "theme/theme";
import type { Account } from "types/accounts";
import { formatAmount } from "utils/accounts";

type AccountSummaryCardProps = {
  accounts: Account[];
  baseCurrency: string;
};

export function AccountSummaryCard({
  accounts,
  baseCurrency,
}: AccountSummaryCardProps) {
  const [isBalanceHidden, setIsBalanceHidden] = useState(false);
  const hasForeignCurrencyAccounts = accounts.some(
    (account) => account.currency !== baseCurrency,
  );
  let totalBalance = 0;
  let missingAccountRates = 0;
  for (const account of accounts) {
    const isForeign = account.currency !== baseCurrency;
    const converted = convertLedgerAmount(
      account.current_balance,
      account.ledger_rate,
    );
    if (converted === null) {
      if (isForeign) missingAccountRates += 1;
    } else {
      totalBalance += converted;
    }
  }
  // 按持有人种类区分计数键，占位持有人也是持有人，但不会与成员 ID 混用。
  const holderCount = new Set(
    accounts.flatMap((account) =>
      account.holders.map((holder) =>
        holder.kind === "placeholder"
          ? `placeholder:${holder.placeholder_id}`
          : `member:${holder.user_id}`,
      ),
    ),
  ).size;
  const balanceText = isBalanceHidden
    ? "******"
    : formatAmount(totalBalance, baseCurrency);
  const balanceParts = isBalanceHidden ? null : splitAmountPrefix(balanceText);

  return (
    <DataItemCard>
      <Stack spacing={1.5}>
        <Stack spacing={0.6}>
          <Typography color="textSecondary" variant="body2">
            {translate("accountUi.AccountSummaryCard.totalBalance")}
          </Typography>
          <Stack direction="row" spacing={0.6} sx={{ alignItems: "center" }}>
            <Typography
              aria-label={balanceText}
              component="p"
              sx={{
                alignItems: "baseline",
                color: "var(--user-theme-action-text)",
                columnGap: 0.75,
                display: "flex",
                fontSize: { xs: 27, sm: 30 },
                fontWeight: 700,
                lineHeight: 1.1,
              }}
            >
              {balanceParts ? (
                <>
                  <Box component="span" sx={balanceCurrencySx}>
                    {balanceParts.prefix}
                  </Box>
                  <Box component="span">{balanceParts.value}</Box>
                </>
              ) : (
                balanceText
              )}
            </Typography>
            <IconButton
              aria-label={
                isBalanceHidden
                  ? translate("accountUi.AccountSummaryCard.showBalance")
                  : translate("accountUi.AccountSummaryCard.hideBalance")
              }
              onClick={() => setIsBalanceHidden((prev) => !prev)}
              size="small"
              sx={balanceVisibilityButtonSx}
            >
              {isBalanceHidden ? (
                <VisibilityOutlinedIcon fontSize="small" />
              ) : (
                <VisibilityOffOutlinedIcon fontSize="small" />
              )}
            </IconButton>
          </Stack>
          {hasForeignCurrencyAccounts ? (
            <Typography color="textSecondary" variant="caption">
              {translate("exchangeRate.convertedAccountBalances")}
            </Typography>
          ) : null}
          {missingAccountRates > 0 ? (
            <Typography color="textSecondary" variant="caption">
              {translate("exchangeRate.missingAccountRates", {
                count: String(missingAccountRates),
              })}
            </Typography>
          ) : null}
        </Stack>

        <Divider />

        <Stack
          direction="row"
          divider={<Divider flexItem orientation="vertical" />}
          spacing={1.5}
          sx={{ justifyContent: "space-between" }}
        >
          <SummaryMetric
            icon={<WalletOutlinedIcon fontSize="small" />}
            label={translate("accountUi.AccountSummaryCard.accountCountLabel")}
            value={translate("accountUi.AccountSummaryCard.accountCount", {
              count: String(accounts.length),
            })}
          />
          <SummaryMetric
            icon={<GroupsOutlinedIcon fontSize="small" />}
            label={translate("accountUi.AccountSummaryCard.holderLabel")}
            value={translate("accountUi.AccountSummaryCard.holderCount", {
              holderCount: String(holderCount),
            })}
          />
        </Stack>
      </Stack>
    </DataItemCard>
  );
}

function splitAmountPrefix(text: string) {
  const match = text.match(/^([^\d]*)(\d.*)$/u);

  if (!match) return null;

  return {
    prefix: match[1].trim(),
    value: match[2],
  };
}

function SummaryMetric({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Stack direction="row" spacing={1.2} sx={{ alignItems: "center", flex: 1 }}>
      <Stack
        data-testid="summary-metric-icon"
        sx={{
          alignItems: "center",
          bgcolor: "var(--user-theme-field-card-selected-bg)",
          borderRadius: `${designTokens.radius.sm}px`,
          color: "var(--user-theme-action-text)",
          height: 38,
          justifyContent: "center",
          width: 38,
        }}
      >
        {icon}
      </Stack>
      <Stack spacing={0.2}>
        <Typography color="textSecondary" variant="caption">
          {label}
        </Typography>
        <Typography sx={{ fontWeight: 900 }}>{value}</Typography>
      </Stack>
    </Stack>
  );
}

const balanceVisibilityButtonSx = {
  "@media (hover: hover)": {
    "&:hover": {
      bgcolor: "var(--user-theme-field-card-selected-bg)",
    },
  },
  color: "text.secondary",
  flexShrink: 0,
  transform: "translateY(5px)",
};

const balanceCurrencySx = {
  fontSize: "0.78em",
  fontWeight: 500,
};
