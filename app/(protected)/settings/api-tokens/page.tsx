import {
  createApiToken,
  revokeApiToken,
} from "internal/apiToken/adapter/next/actions";
import { loadApiTokensView } from "internal/apiToken/adapter/next/loadApiTokensView";
import { SettingsApiTokensTemplate } from "templates/settings/SettingsApiTokens";

export default async function SettingsApiTokensRoute() {
  const view = await loadApiTokensView();

  return (
    <SettingsApiTokensTemplate
      createAction={createApiToken}
      revokeAction={revokeApiToken}
      view={view}
    />
  );
}
