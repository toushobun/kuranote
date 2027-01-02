import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { MouseEvent } from "react";

import { AccountTypeIcon } from "atoms/accounts/AccountTypeIcon/AccountTypeIcon";
import {
  NavigationFeedbackLink,
  navigationPressBleedVar,
} from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import { primaryActionButtonNoHoverBrightenSx } from "atoms/ui/PrimaryActionButton/primaryActionButtonSx";
import { accountDetailHref, routePaths } from "config/paths";
import { SectionCard } from "molecules/ui/SectionCard";
import { designTokens } from "theme/theme";
import { userThemeCardBorder } from "theme/userThemeCardSx";
import type { DashboardAccountSummary } from "types/dashboard";
import { formatAmount } from "utils/accounts";
import { translate } from "i18n/translate";

const cardPaddingX = 1.5;

type DashboardMonthSummaryCardProps = {
  accounts: DashboardAccountSummary[];
  hasLedger?: boolean;
  monthLabel: string;
  /** 无账本时「创建第一个账本」：打开创建账本向导。 */
  onCreateLedger?: (event: MouseEvent) => void;
};

export function DashboardMonthSummaryCard({
  accounts,
  hasLedger = true,
  monthLabel,
  onCreateLedger,
}: DashboardMonthSummaryCardProps) {
  return (
    <SectionCard
      sx={{
        borderRadius: `${designTokens.radius.lg}px`,
        overflow: "hidden",
        p: cardPaddingX,
        // 账户行按下颜色左右贴到卡片边缘。
        [navigationPressBleedVar]: `${cardPaddingX * 8}px`,
      }}
    >
      <Stack spacing={1.1}>
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <Typography
            sx={{ color: "text.primary", fontSize: 15, fontWeight: 900 }}
          >
            {translate("dashboardUi.DashboardMonthSummaryCard.title")}
          </Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 12 }}>
            {hasLedger
              ? monthLabel
              : translate(
                  "dashboardUi.DashboardMonthSummaryCard.noLedgerBadge",
                )}
          </Typography>
        </Stack>

        {!hasLedger ? (
          <DashboardNoLedgerAccountState onCreateLedger={onCreateLedger} />
        ) : accounts.length > 0 ? (
          <Stack spacing={0}>
            {accounts.map((account) => (
              <NavigationFeedbackLink
                href={accountDetailHref(account.id, routePaths.dashboard)}
                key={account.id}
                sx={{
                  alignItems: "center",
                  borderTop: userThemeCardBorder,
                  display: "flex",
                  gap: 1.1,
                  justifyContent: "flex-start",
                  minHeight: 40,
                  py: 0.75,
                  textAlign: "left",
                  width: "100%",
                }}
              >
                <AccountTypeIcon fontSize="medium" type={account.type} />
                <Typography
                  noWrap
                  sx={{
                    color: "text.primary",
                    flex: 1,
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  {account.name}
                </Typography>
                <Typography
                  sx={{ color: "text.primary", fontSize: 13, fontWeight: 900 }}
                >
                  {formatAmount(account.balance, account.currency)}
                </Typography>
              </NavigationFeedbackLink>
            ))}
          </Stack>
        ) : (
          <Typography sx={{ color: "text.secondary", fontSize: 12 }}>
            {translate("dashboardUi.DashboardMonthSummaryCard.empty")}
          </Typography>
        )}
      </Stack>
    </SectionCard>
  );
}

function DashboardNoLedgerAccountState({
  onCreateLedger,
}: {
  onCreateLedger?: (event: MouseEvent) => void;
}) {
  return (
    <Stack
      direction={{ xs: "row", sm: "row" }}
      spacing={1.25}
      sx={{
        alignItems: "center",
        borderTop: userThemeCardBorder,
        pb: 0.2,
        pt: 1.2,
      }}
    >
      <Box
        aria-hidden="true"
        data-testid="dashboard-no-ledger-account-illustration-slot"
        sx={{
          backgroundImage: "var(--user-theme-dashboard-account-empty-image)",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          backgroundSize: "contain",
          flex: "0 0 auto",
          height: { xs: 82, sm: 90 },
          width: { xs: 84, sm: 96 },
        }}
      />

      <Stack spacing={0.8} sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          sx={{ color: "text.secondary", fontSize: 13, fontWeight: 700 }}
        >
          {translate(
            "dashboardUi.DashboardMonthSummaryCard.noLedgerDescription",
          )}
        </Typography>
        <PrimaryActionButton
          onClick={onCreateLedger}
          size="small"
          sx={{
            borderRadius: `${designTokens.radius.lg}px`,
            boxShadow: "0 6px 18px var(--user-theme-fab-shadow)",
            fontWeight: 900,
            minHeight: 40,
            px: 1.6,
            py: 0.85,
            textDecoration: "none",
            ...primaryActionButtonNoHoverBrightenSx,
          }}
        >
          {translate("dashboardUi.DashboardMonthSummaryCard.createLedger")}
        </PrimaryActionButton>
      </Stack>
    </Stack>
  );
}
