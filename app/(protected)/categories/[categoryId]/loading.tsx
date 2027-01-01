import { routePaths } from "config/paths";
import { SpendingDetailSkeleton } from "templates/statistics/SpendingDetail";

export default function CategoryDetailLoading() {
  return (
    <SpendingDetailSkeleton
      avatarVariant="rounded"
      backHref={routePaths.categories}
    />
  );
}
