import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { translate } from "i18n/translate";
import { ArchiveAccountButton } from "molecules/accounts/ArchiveAccountButton";
import { AccountFormPageSkeleton } from "templates/accounts/AccountFormPageSkeleton";
import { settingsPageActionButtonSx } from "templates/layout/SettingsPageLayout";

export default function AccountEditLoading() {
  return (
    <LoadingFade>
      <AccountFormPageSkeleton
        action={
          <ArchiveAccountButton
            label={translate("account.form.archive")}
            pending={false}
            size="small"
            state={{}}
            sx={settingsPageActionButtonSx}
          />
        }
        loadingLabel={translate("account.form.editLoading")}
        submitLabel={translate("account.form.saveChanges")}
        title={translate("account.form.editTitle")}
      />
    </LoadingFade>
  );
}
