import Box from "@mui/material/Box";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { SettingsEntryGroupSkeleton } from "organisms/settings/SettingsEntryList/SettingsEntryGroupSkeleton";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

export default function SettingsPreferencesLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        back={{
          href: routePaths.settings,
          label: translate("settings.preferencesPage.backToSettings"),
        }}
        title={translate("settings.preferencesPage.title")}
      >
        <Box
          role="status"
          aria-label={translate("settings.preferencesPage.loading")}
          aria-busy="true"
        >
          <SettingsEntryGroupSkeleton count={4} />
        </Box>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
