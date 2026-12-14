import Skeleton from "@mui/material/Skeleton";

import { renderLoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { accountFormMessages } from "config/accountMessages";
import { AccountFormPageSkeleton } from "templates/accounts/AccountFormPageSkeleton";

export default function AccountEditLoading() {
  return renderLoadingFade(
    <AccountFormPageSkeleton
      action={<Skeleton aria-hidden height={30} width={64} />}
      loadingLabel={accountFormMessages.editLoading}
      subtitle={accountFormMessages.editSubtitle}
      title={accountFormMessages.editTitle}
    />,
  );
}
