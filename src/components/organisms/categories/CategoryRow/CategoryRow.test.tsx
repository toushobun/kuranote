import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  ListSelectionContext,
  useListSelectionState,
} from "organisms/listSelection/useListSelection";
import { findKuraItemIcon } from "test/kuraItemIcon";
import { designTokens } from "theme/theme";
import type { Category } from "types/categories";

import { CategoryRow } from "./CategoryRow";

const category: Category = {
  created_at: "2026-01-01T00:00:00.000Z",
  icon_name: "noodles",
  id: "00000000-0000-4000-8000-000000000103",
  name: "外食",
  parent_id: "00000000-0000-4000-8000-000000000101",
  sort_order: 10,
  type: "expense",
};

const systemChild: Category = {
  ...category,
  id: "00000000-0000-4000-8000-000000000104",
  name: "手续费",
  system_key: "transfer_fee",
};

describe("CategoryRow", () => {
  it("点整行打开编辑，右侧拖动把手传递指针操作", () => {
    const onEdit = vi.fn();
    const onPointerDown = vi.fn();
    render(
      <CategoryRow
        canManageCategories
        caption="餐饮"
        category={category}
        handleProps={{ onPointerDown }}
        onEdit={onEdit}
      />,
    );

    expect(findKuraItemIcon(document.body, "noodles")).toBeInTheDocument();
    expect(screen.getByText("餐饮")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "编辑外食" }));
    expect(onEdit).toHaveBeenCalledExactlyOnceWith(category);

    const handle = screen.getByRole("button", { name: "调整外食排序" });
    fireEvent.pointerDown(handle, { button: 0, isPrimary: true, pointerId: 1 });
    expect(onPointerDown).toHaveBeenCalledOnce();
  });

  it("系统分类显示「系统」，不能点开编辑但能排序", () => {
    render(
      <CategoryRow
        canManageCategories
        category={systemChild}
        handleProps={{}}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.getByText("系统")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "编辑手续费" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "调整手续费排序" }),
    ).toBeInTheDocument();
  });

  it("只读时不能编辑也不能排序", () => {
    render(
      <CategoryRow
        canManageCategories={false}
        category={category}
        handleProps={{}}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.getByText("外食")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("CategoryRow 多选（#1327）", () => {
  function SelectableRows({ onEdit }: { onEdit: () => void }) {
    const selection = useListSelectionState();
    return (
      <ListSelectionContext.Provider value={selection}>
        <span>{`已选 ${selection.selectedIds.length}`}</span>
        <CategoryRow
          canManageCategories
          category={category}
          handleProps={{}}
          onEdit={onEdit}
        />
        <CategoryRow
          canManageCategories
          category={systemChild}
          handleProps={{}}
          onEdit={onEdit}
        />
      </ListSelectionContext.Provider>
    );
  }

  function touch(element: Element, type: "down" | "up") {
    fireEvent(
      element,
      new PointerEvent(`pointer${type}`, {
        bubbles: true,
        button: 0,
        isPrimary: true,
        pointerId: 1,
        pointerType: "touch",
      }),
    );
  }

  it("长按小分类进入多选并选中它，系统分类不能选，编辑与拖动藏起来", () => {
    vi.useFakeTimers();
    const onEdit = vi.fn();
    render(<SelectableRows onEdit={onEdit} />);

    const row = screen.getByRole("button", { name: "编辑外食" });
    touch(row, "down");
    act(() =>
      vi.advanceTimersByTime(designTokens.motion.navigationPush.longPressDelay),
    );
    touch(row, "up");
    vi.useRealTimers();

    expect(screen.getByRole("checkbox", { name: /外食/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(screen.getByText("已选 1")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "调整手续费排序" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: /外食/ }));
    expect(screen.getByText("已选 0")).toBeInTheDocument();
    expect(onEdit).not.toHaveBeenCalled();
  });
});
