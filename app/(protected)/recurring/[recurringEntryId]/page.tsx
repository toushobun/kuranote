import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";

import { RecurringEditorPage } from "../RecurringEditorPage";

export default async function RecurringEditPage({
  params,
}: {
  params: Promise<{ recurringEntryId: string }>;
}) {
  const [noLedgerPage, { recurringEntryId }] = await Promise.all([
    loadNoLedgerPage("recurring"),
    params,
  ]);
  if (noLedgerPage) return noLedgerPage;
  return <RecurringEditorPage entryId={recurringEntryId} />;
}
