import { loadMerchantRepeatView } from "internal/transaction/adapter/next/loadTransactionViews";
import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { RepeatEntryTemplate } from "templates/repeat/RepeatEntry/RepeatEntry";

export default async function RepeatEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ merchantId?: string; period?: string }>;
}) {
  const [noLedgerPage, { merchantId, period }] = await Promise.all([
    loadNoLedgerPage("repeatEntry"),
    searchParams,
  ]);
  if (noLedgerPage) return noLedgerPage;
  const view = await loadMerchantRepeatView(merchantId, period);
  return <RepeatEntryTemplate {...view} />;
}
