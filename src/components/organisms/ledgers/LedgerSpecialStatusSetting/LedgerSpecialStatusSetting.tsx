import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";

import { LedgerSpecialStatusBadges } from "molecules/ledgers/LedgerSpecialStatusBadges/LedgerSpecialStatusBadges";
import {
  LedgerFeatureSwitchCard,
  type LedgerFeatureSwitchCardProps,
} from "organisms/ledgers/LedgerFeatureSwitchCard/LedgerFeatureSwitchCard";

type LedgerSpecialStatusSettingProps = Pick<
  LedgerFeatureSwitchCardProps,
  "enabled" | "onChange" | "onRetry" | "state"
>;

export function LedgerSpecialStatusSetting({
  enabled,
  ...props
}: LedgerSpecialStatusSettingProps) {
  return (
    <LedgerFeatureSwitchCard
      {...props}
      description="可标记待报销的支出"
      enabled={enabled}
      icon={<ReceiptLongRoundedIcon />}
      sectionTitle="明细特殊状态"
      switchLabel="启用特殊状态"
    >
      {enabled ? <LedgerSpecialStatusBadges sx={{ pl: 7.5 }} /> : null}
    </LedgerFeatureSwitchCard>
  );
}
