import { DataImportExportTemplate } from "templates/settings/DataImportExport";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

// 数据导入导出入口页只多读一条「正在后台导入」的任务，加载中直接显示各入口，避免回退到「我的」的骨架。
export default function SettingsDataLoading() {
  return (
    <LoadingFade>
      <DataImportExportTemplate />
    </LoadingFade>
  );
}
