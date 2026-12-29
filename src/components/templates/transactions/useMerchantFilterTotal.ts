"use client";

import { useEffect, useState } from "react";

import { useBackgroundTask } from "lib/react/useBackgroundTask";
import type {
  MerchantSpendingTotal,
  TransactionFilters,
} from "types/transactions";

export type MerchantFilterTotalAction = (
  filters: TransactionFilters,
) => Promise<MerchantSpendingTotal | null>;

/**
 * 明细筛选了某个商家时，筛选结果里这家商家的合计（#1502）。
 * 换筛选或重新读取列表后重新读；读到之前不显示旧的合计。
 */
export function useMerchantFilterTotal({
  filters,
  initialTotal,
  loadAction,
  reloadKey,
}: {
  filters: TransactionFilters;
  initialTotal: MerchantSpendingTotal | null;
  loadAction?: MerchantFilterTotalAction;
  /** 筛选条件与列表重新读取的次数，变了就重新读。 */
  reloadKey: string;
}) {
  const [loaded, setLoaded] = useState({
    key: reloadKey,
    total: initialTotal,
  });
  const [, runTask] = useBackgroundTask();
  const merchantId = filters.merchantId;

  useEffect(() => {
    if (loaded.key === reloadKey || !merchantId || !loadAction) return;
    void runTask(async () => {
      try {
        const total = await loadAction(filters);
        setLoaded({ key: reloadKey, total });
      } catch {
        setLoaded({ key: reloadKey, total: null });
      }
    });
  }, [filters, loadAction, loaded.key, merchantId, reloadKey, runTask]);

  return merchantId && loaded.key === reloadKey && loaded.total
    ? loaded.total
    : null;
}
