import { routePaths } from "config/paths";
import { SpendingDetailSkeleton } from "templates/statistics/SpendingDetail";

export default function MerchantDetailLoading() {
  return <SpendingDetailSkeleton backHref={routePaths.merchants} />;
}
