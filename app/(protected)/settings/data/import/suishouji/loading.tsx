import Stack from "@mui/material/Stack";
import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { DataImportFileCard } from "organisms/settings/DataImportFileCard/DataImportFileCard";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

// 选文件卡是固定内容，直接显示（读取完成前不能点）。
export default function SuishoujiImportLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        back={{
          href: routePaths.settingsData,
          label: translate("dataImportExport.dataTransferBack.backToEntry"),
        }}
        title={translate("dataImportExport.suishoujiImport.title")}
      >
        <Stack
          role="status"
          aria-label={translate("dataImportExport.suishoujiImport.loading")}
          aria-busy="true"
          spacing={2.5}
        >
          <LoadingInert>
            <DataImportFileCard
              description={translate(
                "dataImportExport.suishoujiImport.fileDescription",
              )}
              disabled={false}
              fileName={null}
              isChecking={false}
            />
          </LoadingInert>
        </Stack>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
