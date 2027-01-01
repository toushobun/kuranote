import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";

import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { ApiTokenCreateButton } from "templates/settings/SettingsApiTokens";

export default function SettingsApiTokensLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        stickyHeader
        action={
          <LoadingInert>
            <ApiTokenCreateButton />
          </LoadingInert>
        }
        back={{
          href: routePaths.settingsProfile,
          label: translate("apiToken.backToProfile"),
        }}
        title={translate("apiToken.title")}
      >
        <Box
          role="status"
          aria-label={translate("apiToken.loading")}
          aria-busy="true"
        >
          <DataItemCardList>
            {[0, 1].map((index) => (
              <Skeleton height={84} key={index} variant="rounded" />
            ))}
          </DataItemCardList>
        </Box>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
