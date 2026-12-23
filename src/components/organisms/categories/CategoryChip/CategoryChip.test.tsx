import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { defaultCategoryIcon } from "config/categoryIcons";
import type { Category } from "types/categories";

import {
  ListSelectionContext,
  useListSelectionState,
} from "organisms/listSelection/useListSelection";
import { designTokens } from "theme/theme";

import { CategoryChip } from "./CategoryChip";
import { findKuraItemIcon } from "test/kuraItemIcon";

const category: Category = {
  created_at: "2026-01-01T00:00:00.000Z",
  icon_name: "noodles",
  id: "00000000-0000-4000-8000-000000000103",
  name: "外食",
  parent_id: "00000000-0000-4000-8000-000000000101",
  sort_order: 10,
  type: "expense",
};

describe("CategoryChip", () => {
  it("默认显示编辑和拖拽手柄并传递指针操作", () => {
    const onEdit = vi.fn();
    const onPointerDown = vi.fn();
    const { container } = render(
      <CategoryChip
        canManageCategories
        category={category}
        handleProps={{
          onPointerDown,
        }}
        onEdit={onEdit}
      />,
    );

    expect(findKuraItemIcon(document.body, "noodles")).toBeInTheDocument();
    expect(screen.getByText("外食")).toBeInTheDocument();
    expect(
      container.querySelector(`[data-category-chip-id="${category.id}"]`),
    ).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "编辑外食" }));
    expect(onEdit).toHaveBeenCalledExactlyOnceWith(category);

    const handle = screen.getByRole("button", { name: "调整外食排序" });
    expect(handle).not.toHaveAttribute("aria-keyshortcuts");
    fireEvent.pointerDown(handle, { button: 0, isPrimary: true, pointerId: 1 });
    expect(onPointerDown).toHaveBeenCalledOnce();
  });

  it("只读时隐藏编辑与拖动操作", () => {
    render(
      <CategoryChip
        canManageCategories={false}
        category={category}
        handleProps={{}}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "编辑外食" })).toBeNull();
    expect(screen.queryByRole("button", { name: "调整外食排序" })).toBeNull();
  });

  it("没有图标时使用默认分类图标", () => {
    render(
      <CategoryChip
        canManageCategories={false}
        category={{ ...category, icon_name: null, name: "其他" }}
        handleProps={{}}
        onEdit={vi.fn()}
      />,
    );

    expect(
      findKuraItemIcon(document.body, defaultCategoryIcon),
    ).toBeInTheDocument();
    expect(screen.getByText("其他")).toBeInTheDocument();
  });
});

describe("CategoryChip 多选（#1327）", () => {
  const systemChild: Category = {
    ...category,
    id: "00000000-0000-4000-8000-000000000104",
    name: "手续费",
    system_key: "transfer_fee",
  };

  function SelectableChips({ onEdit = vi.fn() }: { onEdit?: () => void }) {
    const selection = useListSelectionState();
    return (
      <ListSelectionContext.Provider value={selection}>
        <span>{`已选 ${selection.selectedIds.length}`}</span>
        <CategoryChip
          canManageCategories
          category={category}
          handleProps={{}}
          onEdit={onEdit}
        />
        <CategoryChip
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
    render(<SelectableChips onEdit={onEdit} />);

    const chip = screen.getByText("外食");
    touch(chip, "down");
    act(() =>
      vi.advanceTimersByTime(designTokens.motion.navigationPush.longPressDelay),
    );
    touch(chip, "up");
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
