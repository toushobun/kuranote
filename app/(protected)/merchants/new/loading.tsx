import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { LoadingState } from "molecules/ui/LoadingState";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

export default function MerchantCreateLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        back={{
          href: routePaths.merchants,
          label: translate("merchant.page.backToMerchants"),
        }}
        title={translate("merchant.create")}
      >
        <LoadingState description={translate("appUi.newLoading.loading")} />
      </SettingsPageLayout>
    </LoadingFade>
  );
}
