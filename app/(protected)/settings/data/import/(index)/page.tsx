import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import {
  createImportJob,
  startImportJob,
} from "internal/dataImport/adapter/next/actions";
import { loadDataImportHolderMappingOptions } from "internal/dataImport/adapter/next/loadDataImportHolderMappingOptions";
import { DataImportTemplate } from "templates/settings/DataImport";

// 「开始导入」的 Server Action 挂在本页面路由上：开始时要读取上传的导入内容并写入
// 全部执行单元，大文件可能超过平台默认时限，因此显式放宽到 60 秒（#1242）。
export const maxDuration = 60;

export default async function SettingsDataImportRoute() {
  const noLedgerPage = await loadNoLedgerPage("dataImport");
  if (noLedgerPage) return noLedgerPage;

  const {
    canManageMembers,
    members,
    placeholders,
    ledgerId,
    transactionItemSpecialStatusEnabled,
  } = await loadDataImportHolderMappingOptions();

  return (
    <DataImportTemplate
      canCreatePlaceholders={canManageMembers}
      createJobAction={createImportJob}
      holderMembers={members}
      ledgerId={ledgerId}
      holderPlaceholders={placeholders}
      startJobAction={startImportJob}
      transactionItemSpecialStatusEnabled={transactionItemSpecialStatusEnabled}
    />
  );
}
