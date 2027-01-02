import {
  updateHomeGreetingSettings,
  updateLocale,
  updateThemeKey,
  updateTransactionColorScheme,
} from "internal/user/adapter/next/actions";
import { loadHomeGreetingSettings } from "internal/user/adapter/next/loadHomeGreetingSettings";
import { SettingsPreferencesTemplate } from "templates/settings/SettingsPreferences";

export default async function SettingsPreferencesRoute() {
  const homeGreetingSettings = await loadHomeGreetingSettings();

  return (
    <SettingsPreferencesTemplate
      homeGreetingSettings={homeGreetingSettings}
      updateHomeGreetingSettingsAction={updateHomeGreetingSettings}
      updateLocaleAction={updateLocale}
      updateThemeKeyAction={updateThemeKey}
      updateTransactionColorSchemeAction={updateTransactionColorScheme}
    />
  );
}
