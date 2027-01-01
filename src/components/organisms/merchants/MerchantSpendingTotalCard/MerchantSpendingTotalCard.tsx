"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { DataItemCard } from "atoms/ui/DataItemCard";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { merchantDetailMessages } from "config/merchantText";
import { spendingDetailMessages } from "config/spendingDetailMessages";
import { merchantDetailHref } from "config/paths";
import { useCurrentPageReturnTo } from "lib/navigation/useCurrentPageReturnTo";
import { designTokens } from "theme/theme";
import { transactionFlowColors } from "theme/transactionColors";
import type { MerchantSpendingTotal } from "types/transactions";
import { formatAmount } from "utils/accounts";
import { getSpendingFlow } from "utils/spendingSummary";

type MerchantSpendingTotalCardProps = {
  merchant: { iconUrl: string | null; id: string; name: string };
  total: MerchantSpendingTotal;
};

/** 明细筛选 / 搜索结果上方的商家合计卡（#1502）：点进商家消费详情，返回时回到这里。 */
export function MerchantSpendingTotalCard({
  merchant,
  total,
}: MerchantSpendingTotalCardProps) {
  const returnTo = useCurrentPageReturnTo();
  const flow = getSpendingFlow(total);

  return (
    <DataItemCard disablePadding sx={cardSx}>
      <NavigationFeedbackLink
        aria-label={merchantDetailMessages.summaryCardLabel(merchant.name)}
        href={merchantDetailHref(merchant.id, returnTo)}
        sx={linkSx}
      >
        <EntityAvatar
          iconUrl={merchant.iconUrl}
          kind="merchant"
          name={merchant.name}
          size={44}
          toneKey={merchant.id}
        />
        <Stack sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={nameSx}>
            {merchant.name}
          </Typography>
          <Typography sx={countSx}>
            {spendingDetailMessages.countValue(total.transactionCount)}
          </Typography>
        </Stack>
        <Typography
          sx={{ ...amountSx, color: transactionFlowColors[flow].text }}
        >
          {formatAmount(total[flow], total.currency)}
        </Typography>
        <ChevronRightRoundedIcon sx={{ color: "text.secondary" }} />
      </NavigationFeedbackLink>
    </DataItemCard>
  );
}

const cardSx = {
  borderRadius: `${designTokens.radius.xl}px`,
  overflow: "hidden",
};

const linkSx = {
  alignItems: "center",
  color: "inherit",
  display: "flex",
  gap: 1.5,
  px: 2,
  py: 1.5,
  textDecoration: "none",
};

const nameSx = { fontSize: 16, fontWeight: 800 };

const countSx = {
  color: "var(--user-theme-secondary-text)",
  fontSize: 13,
};

const amountSx = {
  flexShrink: 0,
  fontSize: 18,
  fontWeight: 900,
};
