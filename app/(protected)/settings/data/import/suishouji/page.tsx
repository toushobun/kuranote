import {
  executeDataImportBatch,
  prepareImportMerchantMerges,
} from "internal/dataImport/adapter/next/actions";
import { loadSuishoujiImportOptions } from "internal/dataImport/adapter/next/loadSuishoujiImportOptions";
import { loadNoLedgerPage } from "templates/ledgers/loadNoLedgerPage";
import { SuishoujiImportTemplate } from "templates/settings/SuishoujiImport/SuishoujiImport";

// 与「数据导入」页相同：分批导入的 Server Action 挂在本页面路由上，放宽到 60 秒。
export const maxDuration = 60;

export default async function SettingsDataImportSuishoujiRoute() {
  const noLedgerPage = await loadNoLedgerPage("dataImportSuishouji");
  if (noLedgerPage) return noLedgerPage;

  const { knownMerchantNames, ledgerId, ledgerMerchantNames } =
    await loadSuishoujiImportOptions();

  return (
    <SuishoujiImportTemplate
      executeBatchAction={executeDataImportBatch}
      knownMerchantNames={knownMerchantNames}
      ledgerId={ledgerId}
      ledgerMerchantNames={ledgerMerchantNames}
      prepareMerchantMergesAction={prepareImportMerchantMerges}
    />
  );
}
