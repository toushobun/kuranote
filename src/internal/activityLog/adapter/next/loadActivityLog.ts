import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { canWriteTransaction } from "internal/ledger";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";

/** 操作记录页 SSR：每天的条数、最新那天的第一页与当前用户能否撤回。 */
export async function loadActivityLog() {
  const [{ currentLedger, userId }, dependencies] = await Promise.all([
    requireCurrentUserAndLedger(),
    createServerRequestDependencies(),
  ]);
  const service = createRequestContainer(
    dependencies,
  ).activityLog.createService(currentLedger.id);
  const dayCounts = await service.listDayCounts({ actorUserId: null });
  // 默认展开最新的一天（见 getDefaultActivityExpansion）。
  const latestDay = dayCounts[0]?.day ?? null;
  const dayPage = latestDay
    ? await service.listActivities({
        actorUserId: null,
        before: null,
        day: latestDay,
      })
    : null;
  return {
    canUndo: canWriteTransaction(currentLedger.currentUserRole),
    currentUserId: userId,
    dayCounts,
    dayPage,
  };
}
