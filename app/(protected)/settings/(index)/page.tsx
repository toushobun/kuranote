import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { SettingsTemplate } from "templates/settings/Settings";

export default async function SettingsRoute() {
  const { currentLedger } = await getCurrentLedgerContext();

  return <SettingsTemplate currentLedgerName={currentLedger?.name ?? null} />;
}
