import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";

import { RecurringEditorPage } from "../RecurringEditorPage";

export default async function RecurringNewPage() {
  const noLedgerPage = await loadNoLedgerPage("recurring");
  if (noLedgerPage) return noLedgerPage;
  return <RecurringEditorPage entryId={null} />;
}
