import type { ApiTokenSummary } from "internal/apiToken/entity/apiToken";
import { createRequestContainer } from "internal/container";
import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";

export type ApiTokensView = {
  currentLedgerId: string | null;
  ledgers: { id: string; name: string }[];
  tokens: ApiTokenSummary[];
};

/** API 令牌管理页：自己的令牌与可选的账本，加载失败交给页面错误边界处理。 */
export async function loadApiTokensView(): Promise<ApiTokensView> {
  const context = await getCurrentLedgerContext();
  const dependencies = await createServerRequestDependencies();
  const tokens = await createRequestContainer(dependencies)
    .apiToken.createService(context.userId)
    .list();
  return {
    currentLedgerId: context.currentLedger?.id ?? null,
    ledgers: context.ledgers.map(({ id, name }) => ({ id, name })),
    tokens,
  };
}
