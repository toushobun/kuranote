import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";

import { ledgerFeatureSettingMessages } from "config/ledgerMessages";
import {
  LedgerFeatureSwitchCard,
  type LedgerFeatureSwitchCardProps,
} from "organisms/ledgers/LedgerFeatureSwitchCard/LedgerFeatureSwitchCard";

const messages = ledgerFeatureSettingMessages.multiAccountPayment;

type LedgerMultiAccountPaymentSettingProps = Pick<
  LedgerFeatureSwitchCardProps,
  "canEdit" | "enabled" | "onChange" | "onRetry" | "state"
>;

/** 账本「多账户付款」开关（#931）：开启后记账表单才能添加多个付款账户。 */
export function LedgerMultiAccountPaymentSetting(
  props: LedgerMultiAccountPaymentSettingProps,
) {
  return (
    <LedgerFeatureSwitchCard
      {...props}
      description={messages.description}
      icon={<PaymentsRoundedIcon />}
      sectionTitle={messages.sectionTitle}
      switchLabel={messages.switchLabel}
    />
  );
}
