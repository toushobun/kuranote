import { createRequestContainer } from "internal/container";
import { getLedgerSetupTemplate } from "internal/ledger";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";

/**
 * 随手记导入页 SSR 入口（#876）：识别备注里的商家时要用到的「认识的商家名」，
 * 即账本商家（名称、显示名、别名）与预设商家（名称、别名）；
 * 另外单独返回账本商家名，合并写法相近的商家时标出「账本里已有」（#1238）。
 */
export async function loadSuishoujiImportOptions() {
  const [{ currentLedger }, dependencies] = await Promise.all([
    requireCurrentUserAndLedger(),
    createServerRequestDependencies(),
  ]);

  const ledgerMerchantNames = await createRequestContainer(dependencies)
    .dataImport.createExecutionService(currentLedger)
    .loadMerchantNames({ ledgerId: currentLedger.id });
  const presetMerchantNames = (
    getLedgerSetupTemplate("jp")?.merchants ?? []
  ).flatMap((merchant) => [
    merchant.name,
    ...merchant.aliases.map((alias) => alias.alias),
  ]);

  return {
    knownMerchantNames: [
      ...new Set([...ledgerMerchantNames, ...presetMerchantNames]),
    ],
    ledgerId: currentLedger.id,
    ledgerMerchantNames,
  };
}
