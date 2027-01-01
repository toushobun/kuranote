import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";

import { translate } from "i18n/translate";
import {
  LedgerFeatureSwitchCard,
  type LedgerFeatureSwitchCardProps,
} from "organisms/ledgers/LedgerFeatureSwitchCard/LedgerFeatureSwitchCard";

type LedgerMultiAccountPaymentSettingProps = Pick<
  LedgerFeatureSwitchCardProps,
  "enabled" | "onChange" | "onRetry" | "state"
>;

/** 账本「多账户付款」开关（#931）：开启后记账表单才能添加多个付款账户。 */
export function LedgerMultiAccountPaymentSetting(
  props: LedgerMultiAccountPaymentSettingProps,
) {
  return (
    <LedgerFeatureSwitchCard
      {...props}
      icon={<PaymentsRoundedIcon />}
      sectionTitle={translate(
        "ledger.featureSetting.multiAccountPayment.sectionTitle",
      )}
      switchLabel={translate(
        "ledger.featureSetting.multiAccountPayment.switchLabel",
      )}
    />
  );
}
