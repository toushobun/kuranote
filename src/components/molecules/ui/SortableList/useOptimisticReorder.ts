"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createErrorState } from "internal/shared/adapter/next/actionState";
import type { ActionState } from "types/actions";

export function orderItemsByIds<T extends { id: string }>(
  items: T[],
  ids: string[],
) {
  const positions = new Map(ids.map((id, index) => [id, index]));
  return [...items].sort(
    (a, b) =>
      (positions.get(a.id) ?? ids.length) - (positions.get(b.id) ?? ids.length),
  );
}

/**
 * 只调整其中一部分项目的相对顺序：subsetIds 里的项目按新顺序依次填回它们原来占的位置，
 * 其他项目位置不变。例：分组里拖动商家排序后写回全部商家的顺序。
 */
export function replaceSubsetOrder(ids: string[], subsetIds: string[]) {
  const subset = new Set(subsetIds);
  let next = 0;
  return ids.map((id) => (subset.has(id) ? subsetIds[next++] : id));
}

export function useOptimisticReorder<T>({
  items,
  action,
  onError,
  fallbackMessage,
}: {
  items: T;
  action: (formData: FormData) => Promise<ActionState>;
  onError: (state: ActionState) => void;
  fallbackMessage: string;
}) {
  const [order, setOrder] = useState<{
    source: T;
    apply: (items: T) => T;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const latestItems = useRef(items);
  const submitting = useRef(false);
  useEffect(() => {
    latestItems.current = items;
  }, [items]);
  const orderedItems =
    order && (isPending || order.source === items) ? order.apply(items) : items;

  /**
   * 默认提交到 action；同一列表里另一种排序写入（如分类跨大分类移动）可用
   * options 换成自己的 action 与结果回调，共用乐观更新与防连发。
   */
  function submitOrder(
    formData: FormData,
    apply: (items: T) => T,
    options: {
      action?: (formData: FormData) => Promise<ActionState>;
      fallbackMessage?: string;
      onError?: (state: ActionState) => void;
      onSuccess?: () => void;
    } = {},
  ) {
    const submitAction = options.action ?? action;
    const handleError = options.onError ?? onError;
    if (submitting.current) return;
    submitting.current = true;
    const previous = order;
    const source = items;
    const applyOrder =
      previous?.source === source
        ? (items: T) => apply(previous.apply(items))
        : apply;
    setOrder({ source, apply: applyOrder });
    startTransition(async () => {
      try {
        const result = await submitAction(formData);
        if (result.error) {
          setOrder(latestItems.current === source ? previous : null);
          handleError(result);
        } else {
          setOrder({ source: latestItems.current, apply: applyOrder });
          options.onSuccess?.();
        }
      } catch {
        setOrder(latestItems.current === source ? previous : null);
        handleError(
          createErrorState(options.fallbackMessage ?? fallbackMessage),
        );
      } finally {
        submitting.current = false;
      }
    });
  }

  return { orderedItems, isPending, submitOrder };
}
