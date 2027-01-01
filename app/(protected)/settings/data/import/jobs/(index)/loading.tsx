import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { DataItemCard } from "atoms/ui/DataItemCard";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

export default function ImportJobHistoryLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        stickyHeader
        back={{
          href: routePaths.settingsData,
          label: translate("dataImportExport.dataTransferBack.backToEntry"),
        }}
        title={translate("dataImportExport.importJobHistory.title")}
      >
        <DataItemCard>
          <Stack
            aria-busy="true"
            aria-label={translate("dataImportExport.importJobHistory.loading")}
            divider={<Divider />}
            role="status"
            spacing={1.5}
          >
            {[0, 1, 2].map((index) => (
              <Stack key={index} spacing={0.5}>
                <Skeleton variant="text" width="55%" />
                <Skeleton variant="text" width="40%" />
              </Stack>
            ))}
          </Stack>
        </DataItemCard>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
