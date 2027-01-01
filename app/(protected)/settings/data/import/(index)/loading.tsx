import Stack from "@mui/material/Stack";
import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { DataImportFileCard } from "organisms/settings/DataImportFileCard/DataImportFileCard";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { DataImportFormatDescriptionCard } from "templates/settings/DataImport";

// 选文件卡与格式说明是固定内容，直接显示（读取完成前不能点）。
export default function DataImportLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        back={{
          href: routePaths.settingsData,
          label: translate("dataImportExport.dataTransferBack.backToEntry"),
        }}
        title={translate("dataImportExport.dataImportPage.title")}
      >
        <Stack
          role="status"
          aria-label={translate("dataImportExport.dataImportPage.loading")}
          aria-busy="true"
          spacing={2.5}
        >
          <LoadingInert>
            <DataImportFileCard
              description={translate(
                "dataImportExport.dataImportFileField.description",
              )}
              disabled={false}
              fileName={null}
              isChecking={false}
            />
          </LoadingInert>
          <LoadingInert>
            <DataImportFormatDescriptionCard />
          </LoadingInert>
        </Stack>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
