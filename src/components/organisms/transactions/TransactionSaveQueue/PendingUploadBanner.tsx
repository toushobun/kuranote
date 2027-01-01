"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import CloudOffRoundedIcon from "@mui/icons-material/CloudOffRounded";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { pendingUploadsHref } from "config/paths";
import { useCurrentPageReturnTo } from "lib/navigation/useCurrentPageReturnTo";
import { translate } from "i18n/translate";
import { needsUploadAttention } from "utils/transactionSaveQueue/queueSelectors";

import { useTransactionSaveQueueItems } from "./TransactionSaveQueueProvider";

/** 有记录被服务器拒绝或多次没传上时，在明细列表顶部提醒（#1270）。 */
export function PendingUploadBanner() {
  const items = useTransactionSaveQueueItems();
  const returnTo = useCurrentPageReturnTo();
  const count = items.filter(needsUploadAttention).length;
  if (count === 0) return null;
  return (
    <DataItemCard disablePadding sx={{ overflow: "hidden" }}>
      <NavigationFeedbackLink
        href={pendingUploadsHref(returnTo)}
        sx={{
          alignItems: "center",
          display: "flex",
          gap: 1.5,
          justifyContent: "flex-start",
          p: dataItemCardPadding,
          textAlign: "left",
          width: "100%",
        }}
      >
        <Stack
          sx={{
            alignItems: "center",
            bgcolor: "error.light",
            borderRadius: "50%",
            color: "error.contrastText",
            flexShrink: 0,
            height: 36,
            justifyContent: "center",
            width: 36,
          }}
        >
          <CloudOffRoundedIcon fontSize="small" />
        </Stack>
        <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 700 }}>
            {translate("transactionSaveQueue.bannerTitle", {
              count: String(count),
            })}
          </Typography>
          <Typography color="textSecondary" variant="body2">
            {translate("transactionSaveQueue.bannerDescription")}
          </Typography>
        </Stack>
        <ChevronRightRoundedIcon sx={{ color: "text.secondary" }} />
      </NavigationFeedbackLink>
    </DataItemCard>
  );
}
