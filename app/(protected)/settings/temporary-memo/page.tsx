import { loadTemporaryMemoView } from "internal/user/adapter/next/loadTemporaryMemoView";
import { SettingsTemporaryMemoTemplate } from "templates/settings/SettingsTemporaryMemo";

export default async function SettingsTemporaryMemoRoute() {
  const view = await loadTemporaryMemoView();

  return <SettingsTemporaryMemoTemplate view={view} />;
}
