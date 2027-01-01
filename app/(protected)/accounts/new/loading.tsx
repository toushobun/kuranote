import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { translate } from "i18n/translate";
import { AccountFormPageSkeleton } from "templates/accounts/AccountFormPageSkeleton";

export default function AccountCreateLoading() {
  return (
    <LoadingFade>
      <AccountFormPageSkeleton
        loadingLabel={translate("account.form.loading")}
        submitLabel={translate("account.form.save")}
        title={translate("account.form.createTitle")}
      />
    </LoadingFade>
  );
}
