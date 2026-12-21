import { arrayMove } from "@dnd-kit/sortable";

/** 拖动小分类期间各大分类下的小分类 id 顺序。 */
export type ChildOrder = Readonly<Record<string, readonly string[]>>;

/** 大分类整卡作为放置目标时的 id 前缀，避免与大分类自身的排序 id 冲突。 */
export const parentDropIdPrefix = "parent-drop:";

export function toParentDropId(parentId: string) {
  return `${parentDropIdPrefix}${parentId}`;
}

export function parseParentDropId(id: string) {
  return id.startsWith(parentDropIdPrefix)
    ? id.slice(parentDropIdPrefix.length)
    : null;
}

export function findParentId(order: ChildOrder, childId: string) {
  return (
    Object.keys(order).find((parentId) => order[parentId].includes(childId)) ??
    null
  );
}

/**
 * 拖到另一个展开的大分类：从原位置拿出，插到 overChildId 的位置；
 * 没有指向具体小分类时放到最后。同一大分类内的排序交给 dnd-kit 的动画处理。
 */
export function moveChildAcross(
  order: ChildOrder,
  childId: string,
  targetParentId: string,
  overChildId: string | null,
): ChildOrder {
  const sourceParentId = findParentId(order, childId);
  if (!sourceParentId || sourceParentId === targetParentId) return order;

  const target = [...(order[targetParentId] ?? [])];
  const overIndex = overChildId ? target.indexOf(overChildId) : -1;
  target.splice(overIndex < 0 ? target.length : overIndex, 0, childId);

  return {
    ...order,
    [sourceParentId]: order[sourceParentId].filter((id) => id !== childId),
    [targetParentId]: target,
  };
}

export type ChildDropResult =
  | { kind: "none" }
  | { kind: "reorder"; parentId: string; ids: string[] }
  | { kind: "move"; parentId: string; ids: string[] };

/** 松手时决定提交排序、移动，还是什么都不做。 */
export function resolveChildDrop({
  childId,
  collapsedTargetId,
  order,
  originalOrder,
  overId,
}: {
  childId: string;
  /** 指向收起的大分类时，放到它的最后。 */
  collapsedTargetId: string | null;
  order: ChildOrder;
  originalOrder: ChildOrder;
  overId: string | null;
}): ChildDropResult {
  const originParentId = findParentId(originalOrder, childId);
  if (!originParentId) return { kind: "none" };

  if (collapsedTargetId && collapsedTargetId !== originParentId) {
    return {
      ids: [...(originalOrder[collapsedTargetId] ?? []), childId],
      kind: "move",
      parentId: collapsedTargetId,
    };
  }

  const parentId = findParentId(order, childId);
  if (!parentId) return { kind: "none" };
  let ids = [...order[parentId]];
  if (overId && overId !== childId && ids.includes(overId)) {
    ids = arrayMove(ids, ids.indexOf(childId), ids.indexOf(overId));
  }

  if (parentId !== originParentId) return { ids, kind: "move", parentId };
  const unchanged = ids.every(
    (id, index) => originalOrder[parentId][index] === id,
  );
  return unchanged ? { kind: "none" } : { ids, kind: "reorder", parentId };
}
