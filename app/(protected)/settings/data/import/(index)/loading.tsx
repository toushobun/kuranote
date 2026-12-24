import Stack from "@mui/material/Stack";
import { routePaths } from "config/paths";
import {
  dataImportFileFieldMessages as fileMessages,
  dataTransferBackMessages,
  dataImportPageMessages as messages,
} from "config/dataImportExportMessages";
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
          label: dataTransferBackMessages.backToEntry,
        }}
        title={messages.title}
      >
        <Stack
          role="status"
          aria-label={messages.loading}
          aria-busy="true"
          spacing={2.5}
        >
          <LoadingInert>
            <DataImportFileCard
              description={fileMessages.description}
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
