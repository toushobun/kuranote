import { describe, expect, it } from "vitest";

import {
  findParentId,
  moveChildAcross,
  parseParentDropId,
  resolveChildDrop,
  toParentDropId,
} from "./categoryTreeOrder";

const order = { a: ["a1", "a2"], b: ["b1", "b2"], c: [] };

describe("categoryTreeOrder", () => {
  it("大分类放置 id 可以往返转换，普通 id 不会被误认", () => {
    expect(parseParentDropId(toParentDropId("a"))).toBe("a");
    expect(parseParentDropId("a1")).toBeNull();
  });

  it("找到小分类所在的大分类", () => {
    expect(findParentId(order, "b2")).toBe("b");
    expect(findParentId(order, "x")).toBeNull();
  });

  it("拖到另一个大分类时插到指向的位置，没有指向时放到最后", () => {
    expect(moveChildAcross(order, "a1", "b", "b2")).toEqual({
      a: ["a2"],
      b: ["b1", "a1", "b2"],
      c: [],
    });
    expect(moveChildAcross(order, "a1", "c", null)).toEqual({
      a: ["a2"],
      b: ["b1", "b2"],
      c: ["a1"],
    });
    expect(moveChildAcross(order, "a1", "a", "a2")).toBe(order);
  });

  it("松手在收起的大分类上时移到它的最后", () => {
    expect(
      resolveChildDrop({
        childId: "a1",
        collapsedTargetId: "b",
        order,
        originalOrder: order,
        overId: null,
      }),
    ).toEqual({ ids: ["b1", "b2", "a1"], kind: "move", parentId: "b" });
  });

  it("松手在展开的其他大分类里时按预览位置移动", () => {
    const preview = moveChildAcross(order, "a1", "b", "b2");
    expect(
      resolveChildDrop({
        childId: "a1",
        collapsedTargetId: null,
        order: preview,
        originalOrder: order,
        overId: "b1",
      }),
    ).toEqual({ ids: ["a1", "b1", "b2"], kind: "move", parentId: "b" });
  });

  it("同一大分类内换位置时只提交排序，没变化时什么都不做", () => {
    expect(
      resolveChildDrop({
        childId: "a1",
        collapsedTargetId: null,
        order,
        originalOrder: order,
        overId: "a2",
      }),
    ).toEqual({ ids: ["a2", "a1"], kind: "reorder", parentId: "a" });
    expect(
      resolveChildDrop({
        childId: "a1",
        collapsedTargetId: "a",
        order,
        originalOrder: order,
        overId: null,
      }),
    ).toEqual({ kind: "none" });
  });
});
