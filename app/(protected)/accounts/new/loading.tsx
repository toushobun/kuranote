import { accountFormMessages } from "config/accountMessages";
import { AccountFormPageSkeleton } from "templates/accounts/AccountFormPageSkeleton";

import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
export default function AccountCreateLoading() {
  return (
    <LoadingFade>
      <AccountFormPageSkeleton
        loadingLabel={accountFormMessages.loading}
        subtitle={accountFormMessages.createSubtitle}
        title={accountFormMessages.createTitle}
      />
    </LoadingFade>
  );
}
