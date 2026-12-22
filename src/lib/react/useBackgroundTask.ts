import { useCallback, useState } from "react";

/**
 * 页面里的后台读取（展开月份、滚动加载更多、筛选结果等）专用的处理中状态。
 *
 * 不用 `useTransition` 的 async 回调：React 19 会把还没完成的 async transition
 * 和之后的所有 transition 绑在一起，Next.js 的页面跳转也是 transition，
 * 结果是读取没完成之前，点底部导航既不出骨架也不跳转，只能干等。
 * 这里用普通 state 记录处理中，读取多慢都不会挡住跳转。
 */
export function useBackgroundTask() {
  const [pendingCount, setPendingCount] = useState(0);

  const runTask = useCallback(async (task: () => Promise<void>) => {
    setPendingCount((count) => count + 1);
    try {
      await task();
    } finally {
      setPendingCount((count) => count - 1);
    }
  }, []);

  return [pendingCount > 0, runTask] as const;
}
