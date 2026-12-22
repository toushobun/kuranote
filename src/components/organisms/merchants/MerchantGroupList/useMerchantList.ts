"use client";

import { useState } from "react";
import { merchantErrorCodes, merchantErrorMessages } from "internal/merchant";
import {
  orderItemsByIds,
  replaceSubsetOrder,
  useOptimisticReorder,
} from "molecules/ui/SortableList/useOptimisticReorder";
import type {
  Merchant,
  MerchantActionState,
  MerchantReorderAction,
} from "types/merchants";

export function useMerchantList({
  merchants,
  reorderAction,
  disabled,
}: {
  merchants: Merchant[];
  reorderAction?: MerchantReorderAction;
  disabled: boolean;
}) {
  const [errorState, setErrorState] = useState<MerchantActionState>({});
  const reorder = useOptimisticReorder({
    items: merchants,
    action: async (formData) => (reorderAction ? reorderAction(formData) : {}),
    onError: setErrorState,
    fallbackMessage:
      merchantErrorMessages[merchantErrorCodes.merchantReorderFailed],
  });
  const sortingDisabled = disabled || reorder.isPending || !reorderAction;

  function submitOrder(ids: string[]) {
    if (sortingDisabled || !reorderAction) return;
    const formData = new FormData();
    formData.set("merchantIds", JSON.stringify(ids));
    reorder.submitOrder(formData, (items) => orderItemsByIds(items, ids));
  }

  /** 分组里拖动排序：只调整这一组商家的相对顺序，再提交全部商家的顺序。 */
  function submitGroupOrder(groupIds: string[]) {
    submitOrder(
      replaceSubsetOrder(
        reorder.orderedItems.map((merchant) => merchant.id),
        groupIds,
      ),
    );
  }

  return {
    orderedMerchants: reorder.orderedItems,
    disabled: sortingDisabled,
    submitGroupOrder,
    submitOrder,
    errorState,
  };
}
