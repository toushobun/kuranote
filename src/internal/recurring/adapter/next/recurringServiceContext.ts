import "server-only";

import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import type { RequestDependencies } from "internal/shared/context/requestDependencies";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";

/** 当前账本、当前用户的定期记账服务。 */
export async function getRecurringService(dependencies?: RequestDependencies) {
  const [{ currentLedger, userId }, resolvedDependencies] = await Promise.all([
    requireCurrentUserAndLedger(),
    dependencies ?? createServerRequestDependencies(),
  ]);
  return {
    currentLedger,
    service: createRequestContainer(
      resolvedDependencies,
    ).recurring.createService(currentLedger, userId),
  };
}
