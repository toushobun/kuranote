import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { loadSettingsMenuProfile } from "internal/user/adapter/next/loadSettingsMenuProfile";
import { SettingsTemplate } from "templates/settings/Settings";

export default async function SettingsRoute() {
  const [{ currentLedger }, profile] = await Promise.all([
    getCurrentLedgerContext(),
    loadSettingsMenuProfile(),
  ]);

  return (
    <SettingsTemplate
      currentLedgerName={currentLedger?.name ?? null}
      profile={profile}
    />
  );
}
