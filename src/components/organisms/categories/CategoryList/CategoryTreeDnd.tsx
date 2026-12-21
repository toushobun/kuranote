"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  pointerWithin,
  useDroppable,
  type CollisionDetection,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext } from "@dnd-kit/sortable";
import Box from "@mui/material/Box";
import { useId, useRef, useState, type ReactNode } from "react";

import {
  SortableListContext,
  sortableAccessibility,
  sortableListCollisionDetection,
  useSortableSensors,
} from "molecules/ui/SortableList/SortableList";
import type { CategoryTreeItem } from "types/categories";

import {
  findParentId,
  moveChildAcross,
  parseParentDropId,
  resolveChildDrop,
  toParentDropId,
  type ChildOrder,
} from "./categoryTreeOrder";

export type CategoryTreeDndState = {
  /** 当前预览中该大分类下的小分类 id 顺序。 */
  childIdsOf: (parentId: string) => readonly string[];
  draggingChildId: string | null;
  draggingRoots: boolean;
  /** 小分类正悬停在这个收起的大分类上。 */
  dropParentId: string | null;
};

type CategoryTreeDndProps = {
  children: (state: CategoryTreeDndState) => ReactNode;
  disabled: boolean;
  expandedIds: ReadonlySet<string>;
  onMoveChild: (childId: string, parentId: string, ids: string[]) => void;
  onReorderChildren: (parentId: string, ids: string[]) => void;
  onReorderRoots: (ids: string[]) => void;
  /** 拖动小分类时跟手显示的样子。 */
  renderChildOverlay: (childId: string) => ReactNode;
  roots: CategoryTreeItem[];
};

function toChildOrder(roots: CategoryTreeItem[]): ChildOrder {
  return Object.fromEntries(
    roots.map((root) => [root.id, root.children.map((child) => child.id)]),
  );
}

/**
 * 分类树的拖动：大分类之间排序；小分类在大分类内排序，或拖到同类型的
 * 其他大分类下（#1257）。展开的大分类可插到指定位置，收起的放到最后。
 */
export function CategoryTreeDnd({
  children,
  disabled,
  expandedIds,
  onMoveChild,
  onReorderChildren,
  onReorderRoots,
  renderChildOverlay,
  roots,
}: CategoryTreeDndProps) {
  const id = useId();
  const sensors = useSortableSensors();
  const [draggingRoots, setDraggingRoots] = useState(false);
  const [draggingChildId, setDraggingChildId] = useState<string | null>(null);
  const [preview, setPreviewState] = useState<ChildOrder | null>(null);
  const [dropParentId, setDropParentIdState] = useState<string | null>(null);
  // 松手可能紧跟在最后一次 dragOver 之后、重新渲染之前：松手时读 ref 里的最新值。
  const latest = useRef<{
    dropParentId: string | null;
    preview: ChildOrder | null;
  }>({ dropParentId: null, preview: null });
  function setPreview(next: ChildOrder | null) {
    latest.current.preview = next;
    setPreviewState(next);
  }
  function setDropParentId(next: string | null) {
    latest.current.dropParentId = next;
    setDropParentIdState(next);
  }

  const rootIds = roots.map((root) => root.id);
  const rootIdSet = new Set(rootIds);
  const originalOrder = toChildOrder(roots);
  const order = preview ?? originalOrder;
  const rootById = new Map(roots.map((root) => [root.id, root]));
  const childById = new Map(
    roots.flatMap((root) => root.children.map((child) => [child.id, child])),
  );

  // 系统小分类只能在原大分类内排序；普通小分类不能进系统大分类。
  function canDropInto(childId: string, parentId: string) {
    const child = childById.get(childId);
    if (!child) return false;
    if (child.system_key) return parentId === child.parent_id;
    return !rootById.get(parentId)?.system_key;
  }

  const collisionDetection: CollisionDetection = (args) => {
    const activeId = String(args.active.id);
    if (rootIdSet.has(activeId)) {
      return sortableListCollisionDetection({
        ...args,
        droppableContainers: args.droppableContainers.filter((container) =>
          rootIdSet.has(String(container.id)),
        ),
      });
    }

    // 先看手指在哪个大分类的卡片里，再在该卡片展开的小分类中找最近的位置。
    const parentHit = pointerWithin({
      ...args,
      droppableContainers: args.droppableContainers.filter((container) => {
        const parentId = parseParentDropId(String(container.id));
        return parentId !== null && canDropInto(activeId, parentId);
      }),
    })[0];
    if (!parentHit) return [];
    const parentId = parseParentDropId(String(parentHit.id)) as string;
    const childIds = new Set(order[parentId] ?? []);
    const point = args.pointerCoordinates;
    if (!expandedIds.has(parentId) || childIds.size === 0 || !point) {
      return [parentHit];
    }

    return closestCenter({
      ...args,
      collisionRect: {
        bottom: point.y,
        height: 0,
        left: point.x,
        right: point.x,
        top: point.y,
        width: 0,
      },
      droppableContainers: args.droppableContainers.filter((container) =>
        childIds.has(String(container.id)),
      ),
    });
  };

  function reset() {
    setDraggingRoots(false);
    setDraggingChildId(null);
    setPreview(null);
    setDropParentId(null);
  }

  function handleDragStart({ active }: DragStartEvent) {
    const activeId = String(active.id);
    if (rootIdSet.has(activeId)) setDraggingRoots(true);
    else setDraggingChildId(activeId);
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    const activeId = String(active.id);
    if (rootIdSet.has(activeId) || !over) return;

    const overId = String(over.id);
    const currentOrder = latest.current.preview ?? originalOrder;
    const targetParentId =
      parseParentDropId(overId) ?? findParentId(currentOrder, overId);
    if (!targetParentId) return;

    const originParentId = findParentId(originalOrder, activeId);
    if (!expandedIds.has(targetParentId)) {
      // 收起的大分类：不在列表里预览，松手时放到最后。
      setPreview(null);
      setDropParentId(
        targetParentId === originParentId ? null : targetParentId,
      );
      return;
    }

    setDropParentId(null);
    if (findParentId(currentOrder, activeId) === targetParentId) return;
    setPreview(
      moveChildAcross(
        currentOrder,
        activeId,
        targetParentId,
        parseParentDropId(overId) === null ? overId : null,
      ),
    );
  }

  return (
    <DndContext
      id={id}
      accessibility={sortableAccessibility}
      collisionDetection={collisionDetection}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragCancel={reset}
      onDragEnd={({ active, over }) => {
        const activeId = String(active.id);
        const overId = over ? String(over.id) : null;
        const { dropParentId: collapsedTargetId, preview: finalPreview } =
          latest.current;
        reset();
        if (disabled) return;

        if (rootIdSet.has(activeId)) {
          if (!overId || !rootIdSet.has(overId) || overId === activeId) return;
          onReorderRoots(
            arrayMove(
              rootIds,
              rootIds.indexOf(activeId),
              rootIds.indexOf(overId),
            ),
          );
          return;
        }

        const result = resolveChildDrop({
          childId: activeId,
          collapsedTargetId,
          order: finalPreview ?? originalOrder,
          originalOrder,
          overId: overId && parseParentDropId(overId) === null ? overId : null,
        });
        if (result.kind === "reorder")
          onReorderChildren(result.parentId, result.ids);
        if (result.kind === "move")
          onMoveChild(activeId, result.parentId, result.ids);
      }}
      onDragOver={handleDragOver}
      onDragStart={handleDragStart}
      sensors={sensors}
    >
      <SortableListContext.Provider
        value={{ disabled, dragging: draggingRoots || !!draggingChildId }}
      >
        <SortableContext items={rootIds}>
          {children({
            childIdsOf: (parentId) => order[parentId] ?? [],
            draggingChildId,
            draggingRoots,
            dropParentId,
          })}
        </SortableContext>
      </SortableListContext.Provider>
      <DragOverlay dropAnimation={null}>
        {draggingChildId ? renderChildOverlay(draggingChildId) : null}
      </DragOverlay>
    </DndContext>
  );
}

/** 拖动小分类时，整张大分类卡片都是放置目标。 */
export function CategoryParentDropZone({
  active,
  children,
  parentId,
}: {
  active: boolean;
  children: ReactNode;
  parentId: string;
}) {
  const { setNodeRef } = useDroppable({
    disabled: !active,
    id: toParentDropId(parentId),
  });

  return (
    <Box data-drop-id={toParentDropId(parentId)} ref={setNodeRef}>
      {children}
    </Box>
  );
}
