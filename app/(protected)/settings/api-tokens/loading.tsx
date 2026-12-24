import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

import { apiTokenMessages as m } from "config/apiTokenMessages";
import { routePaths } from "config/paths";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

export default function SettingsApiTokensLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        stickyHeader
        back={{ href: routePaths.settingsProfile, label: m.backToProfile }}
        title={m.title}
      >
        <Box role="status" aria-label={m.loading} aria-busy="true">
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
