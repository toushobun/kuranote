import { getTransactionReturnTo } from "lib/navigation/transactionReturnTo";
import { PendingUploadsTemplate } from "templates/settings/PendingUploads";

export default async function SettingsPendingUploadsRoute({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  // 从明细等列表点进来时返回原来的页面（含筛选，#1279）。
  return <PendingUploadsTemplate returnTo={getTransactionReturnTo(returnTo)} />;
}
