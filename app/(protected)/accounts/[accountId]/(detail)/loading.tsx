import { routePaths } from "config/paths";
import { SpendingDetailSkeleton } from "templates/statistics/SpendingDetail";

export default function AccountDetailLoading() {
  return <SpendingDetailSkeleton backHref={routePaths.accounts} />;
}
