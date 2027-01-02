import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { loadSettingsMenuProfile } from "internal/user/adapter/next/loadSettingsMenuProfile";
import { SettingsCachedView } from "templates/settings/SettingsCachedPage";

export default async function SettingsRoute() {
  const [{ currentLedger }, profile] = await Promise.all([
    getCurrentLedgerContext(),
    loadSettingsMenuProfile(),
  ]);

  return (
    <SettingsCachedView
      cacheable={currentLedger !== null}
      data={{ currentLedgerName: currentLedger?.name ?? null, profile }}
      staticProps={{}}
    />
  );
}
