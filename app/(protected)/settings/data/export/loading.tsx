import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { exportCurrentLedgerData } from "internal/dataExport/adapter/next/actions";
import { DataExportTemplate } from "templates/settings/DataExport/DataExport";

// 导出页只有固定的选项和按钮、没有要读的数据，加载中直接显示同一个页面。
export default function DataExportLoading() {
  return (
    <LoadingFade>
      <DataExportTemplate exportAction={exportCurrentLedgerData} />
    </LoadingFade>
  );
}
