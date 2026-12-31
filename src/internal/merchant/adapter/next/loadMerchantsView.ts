import { createRequestContainer } from "internal/container";
import { getCurrentLedgerOrRedirect } from "internal/ledger/adapter/next/currentLedger";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";

/** 商家管理页：读取全部商家与分类，分组、搜索都在页面里完成。 */
export async function loadMerchantsView() {
  const [currentLedger, dependencies] = await Promise.all([
    getCurrentLedgerOrRedirect(),
    createServerRequestDependencies(),
  ]);
  const view = await createRequestContainer(dependencies).merchant.service.list(
    { keyword: "", ledgerId: currentLedger.id, tagId: null },
  );
  return { ...view, ledgerId: currentLedger.id };
}

/** 使用中商家的名称与头像；分类 / 账户详情页的商家排行用它显示头像（#1528）。 */
export async function loadMerchantOptions() {
  const [currentLedger, dependencies] = await Promise.all([
    getCurrentLedgerOrRedirect(),
    createServerRequestDependencies(),
  ]);
  return createRequestContainer(
    dependencies,
  ).merchant.service.listActiveOptions({ ledgerId: currentLedger.id });
}
