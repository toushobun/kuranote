import { accountFormMessages } from "config/accountMessages";
import { AccountFormPageSkeleton } from "templates/accounts/AccountFormPageSkeleton";

import { renderLoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
export default function AccountCreateLoading() {
  return renderLoadingFade(
    <AccountFormPageSkeleton
      loadingLabel={accountFormMessages.loading}
      subtitle={accountFormMessages.createSubtitle}
      title={accountFormMessages.createTitle}
    />,
  );
}
