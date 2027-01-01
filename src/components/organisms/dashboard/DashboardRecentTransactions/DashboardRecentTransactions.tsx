"use client";

import { navigationPressBleedVar } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import Box from "@mui/material/Box";
import MuiLink from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";

import { routePaths, transactionEditHref } from "config/paths";
import { dashboardRecentTransactionCount } from "@/constants/recentUsage";
import { TransactionRowLink } from "molecules/transactions/TransactionRowLink";
import { transactionRowCopyHref } from "molecules/transactions/transactionRowCopyHref";
import { SectionCard } from "molecules/ui/SectionCard";
import { useRemovedListRows } from "organisms/listSelection/useListRowDelete";
import { designTokens } from "theme/theme";
import type { DashboardRecentTransaction } from "types/dashboard";
import { translate } from "i18n/translate";

const recentCardPaddingX = 1.2;

type DashboardRecentTransactionsProps = {
  hasLedger?: boolean;
  transactions: DashboardRecentTransaction[];
};

export function DashboardRecentTransactions({
  hasLedger = true,
  transactions,
}: DashboardRecentTransactionsProps) {
  // 刚删掉的记录马上不显示，不等重新读取。
  const removedIds = useRemovedListRows();
  const visibleTransactions = transactions
    .filter((item) => !removedIds.has(item.id))
    .slice(0, dashboardRecentTransactionCount);

  return (
    <Stack spacing={1}>
      <DashboardRecentTransactionsHeader hasLedger={hasLedger} />

      <SectionCard
        sx={{
          borderRadius: `${designTokens.radius.lg}px`,
          overflow: "hidden",
          px: recentCardPaddingX,
          py: 0,
          // 记录行按下颜色左右贴到卡片边缘。
          [navigationPressBleedVar]: `${recentCardPaddingX * 8}px`,
        }}
      >
        {!hasLedger ? (
          <DashboardNoLedgerRecentState />
        ) : visibleTransactions.length > 0 ? (
          <Stack spacing={0}>
            {visibleTransactions.map((item) => (
              <TransactionRowLink
                copyHref={transactionRowCopyHref(item, routePaths.dashboard)}
                href={transactionEditHref(item.id, routePaths.dashboard)}
                item={item}
                key={item.id}
              />
            ))}
          </Stack>
        ) : (
          <Typography
            color="textSecondary"
            sx={{ py: 4, textAlign: "center" }}
            variant="body2"
          >
            {translate("dashboardUi.DashboardRecentTransactions.empty")}
          </Typography>
        )}
      </SectionCard>
    </Stack>
  );
}

/** 「近期记录」标题与「查看全部」；加载画面里也直接显示。 */
export function DashboardRecentTransactionsHeader({
  hasLedger = true,
}: {
  hasLedger?: boolean;
}) {
  return (
    <Stack
      direction="row"
      sx={{ alignItems: "center", justifyContent: "space-between" }}
    >
      <Typography sx={{ color: "text.primary", fontSize: 15, fontWeight: 900 }}>
        {translate("dashboardUi.DashboardRecentTransactions.title")}
      </Typography>
      {hasLedger ? (
        <MuiLink
          component={Link}
          href={routePaths.transactions}
          sx={{
            color: "text.secondary",
            fontSize: 12,
            fontWeight: 800,
            textDecoration: "none",
          }}
        >
          {translate("dashboardUi.DashboardRecentTransactions.viewAll")}
        </MuiLink>
      ) : (
        <Typography sx={{ color: "text.secondary", fontSize: 12 }}>
          {translate("dashboardUi.DashboardRecentTransactions.noLedgerTitle")}
        </Typography>
      )}
    </Stack>
  );
}

function DashboardNoLedgerRecentState() {
  return (
    <Stack spacing={1.2} sx={{ alignItems: "center", px: 1, py: 3.2 }}>
      <Box
        aria-hidden="true"
        data-testid="dashboard-no-ledger-recent-illustration-slot"
        sx={{
          backgroundImage: "var(--user-theme-dashboard-recent-empty-image)",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          backgroundSize: "contain",
          height: 78,
          width: 132,
        }}
      />
      <Typography
        sx={{ color: "text.secondary", fontSize: 13, textAlign: "center" }}
      >
        {translate(
          "dashboardUi.DashboardRecentTransactions.noLedgerDescription",
        )}
      </Typography>
      <Stack spacing={0.8} sx={{ width: "72%" }}>
        <DashboardRecentPlaceholderLine />
        <DashboardRecentPlaceholderLine />
      </Stack>
    </Stack>
  );
}

function DashboardRecentPlaceholderLine() {
  return (
    <Stack direction="row" spacing={0.8} sx={{ alignItems: "center" }}>
      <Box
        aria-hidden="true"
        sx={{
          backgroundColor: "var(--user-theme-segment-bg)",
          borderRadius: "50%",
          height: 10,
          width: 10,
        }}
      />
      <Box
        aria-hidden="true"
        sx={{
          backgroundColor: "var(--user-theme-segment-bg)",
          borderRadius: `${designTokens.radius.full}px`,
          flex: 1,
          height: 8,
        }}
      />
    </Stack>
  );
}
