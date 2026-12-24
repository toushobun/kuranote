import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { accountFormMessages } from "config/accountMessages";
import { AccountFormPageSkeleton } from "templates/accounts/AccountFormPageSkeleton";

export default function AccountCreateLoading() {
  return (
    <LoadingFade>
      <AccountFormPageSkeleton
        loadingLabel={accountFormMessages.loading}
        submitLabel={accountFormMessages.save}
        title={accountFormMessages.createTitle}
      />
    </LoadingFade>
  );
}
