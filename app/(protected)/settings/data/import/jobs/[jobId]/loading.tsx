import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { SectionCard } from "molecules/ui/SectionCard";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

export default function ImportJobLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        back={{
          href: routePaths.settingsDataImportJobs,
          label: translate("dataImportExport.dataTransferBack.backToHistory"),
        }}
        title={translate("dataImportExport.importJobPage.pageTitle")}
      >
        <SectionCard>
          <Stack
            aria-busy="true"
            aria-label={translate("dataImportExport.importJobPage.loading")}
            role="status"
            spacing={1.5}
          >
            <Skeleton variant="text" width="60%" />
            <Skeleton variant="text" width="80%" />
            <Skeleton height={8} variant="rounded" />
            <Skeleton variant="text" width="50%" />
          </Stack>
        </SectionCard>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
