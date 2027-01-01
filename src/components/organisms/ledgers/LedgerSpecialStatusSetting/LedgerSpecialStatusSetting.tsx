import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";

import { LedgerSpecialStatusBadges } from "molecules/ledgers/LedgerSpecialStatusBadges/LedgerSpecialStatusBadges";
import {
  LedgerFeatureSwitchCard,
  type LedgerFeatureSwitchCardProps,
} from "organisms/ledgers/LedgerFeatureSwitchCard/LedgerFeatureSwitchCard";
import { translate } from "i18n/translate";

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
      enabled={enabled}
      icon={<ReceiptLongRoundedIcon />}
      sectionTitle={translate(
        "ledgerUi.LedgerSpecialStatusSetting.sectionTitle",
      )}
      switchLabel={translate("ledgerUi.LedgerSpecialStatusSetting.switchLabel")}
    >
      {enabled ? <LedgerSpecialStatusBadges sx={{ pl: 7.5 }} /> : null}
    </LedgerFeatureSwitchCard>
  );
}
