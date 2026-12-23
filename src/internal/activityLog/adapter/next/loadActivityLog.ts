import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { canWriteTransaction } from "internal/ledger";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";

/** 操作记录页 SSR：第一页与当前用户能否撤回。 */
export async function loadActivityLog() {
  const [{ currentLedger, userId }, dependencies] = await Promise.all([
    requireCurrentUserAndLedger(),
    createServerRequestDependencies(),
  ]);
  const page = await createRequestContainer(dependencies)
    .activityLog.createService(currentLedger.id)
    .listActivities({ actorUserId: null, before: null });
  return {
    canUndo: canWriteTransaction(currentLedger.currentUserRole),
    currentUserId: userId,
    page,
  };
}
