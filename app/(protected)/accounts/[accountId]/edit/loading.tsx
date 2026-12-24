import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { accountFormMessages } from "config/accountMessages";
import { ArchiveAccountButton } from "molecules/accounts/ArchiveAccountButton";
import { AccountFormPageSkeleton } from "templates/accounts/AccountFormPageSkeleton";
import { settingsPageActionButtonSx } from "templates/layout/SettingsPageLayout";

export default function AccountEditLoading() {
  return (
    <LoadingFade>
      <AccountFormPageSkeleton
        action={
          <ArchiveAccountButton
            label={accountFormMessages.archive}
            pending={false}
            size="small"
            state={{}}
            sx={settingsPageActionButtonSx}
          />
        }
        loadingLabel={accountFormMessages.editLoading}
        submitLabel={accountFormMessages.saveChanges}
        title={accountFormMessages.editTitle}
      />
    </LoadingFade>
  );
}
