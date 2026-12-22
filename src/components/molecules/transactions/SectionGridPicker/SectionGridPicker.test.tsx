import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderEntryComponent } from "test/transactionStepFlow";
import { getActiveSectionIndex, SectionGridPicker } from "./SectionGridPicker";

describe("SectionGridPicker", () => {
  it("按滚动位置选择当前最上方的段", () => {
    expect(getActiveSectionIndex([0, 120, 300], 119)).toBe(1);
    expect(getActiveSectionIndex([0, 120, 300], 250)).toBe(1);
    expect(getActiveSectionIndex([0, 120, 300], 300)).toBe(2);
  });

  it("按原分类初始化高亮", () => {
    const onActiveChange = vi.fn();
    renderEntryComponent(
      <SectionGridPicker
        onActiveChange={onActiveChange}
        columns={4}
        initialSectionKey="b"
        sections={[
          { key: "a", label: "饮食", title: "饮食", content: "外食" },
          { key: "b", label: "出行", title: "出行", content: "地铁" },
        ]}
      />,
    );
    expect(screen.getByRole("button", { name: "出行" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(onActiveChange).toHaveBeenLastCalledWith("b");
    fireEvent.click(screen.getByRole("button", { name: "饮食" }));
    expect(onActiveChange).toHaveBeenLastCalledWith("a");
  });

  it("打开时定位到初始段，已选格子在下方时继续滚到完整露出", () => {
    // 模拟面板高 200，两段各高 400，已选格子在第 2 段顶部往下 250 的位置。
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        const group = this.closest('[role="group"]');
        if (!group) return new DOMRect(0, 0, 100, 200);
        const top =
          (group.getAttribute("aria-label") === "出行" ? 400 : 0) -
          group.parentElement!.scrollTop;
        return this === group
          ? new DOMRect(0, top, 100, 400)
          : new DOMRect(0, top + 250, 100, 80);
      },
    );
    renderEntryComponent(
      <SectionGridPicker
        initialSectionKey="b"
        sections={[
          { key: "a", label: "饮食", title: "饮食", content: "外食" },
          {
            key: "b",
            label: "出行",
            title: "出行",
            content: <button aria-pressed="true">地铁</button>,
          },
        ]}
      />,
    );
    const panel = screen.getByRole("group", { name: "出行" }).parentElement!;
    expect(panel.scrollTop).toBe(530);
    vi.restoreAllMocks();
  });

  it("点击左栏定位右栏，手动滚动重新计算高亮", () => {
    renderEntryComponent(
      <SectionGridPicker
        sections={[
          { key: "a", label: "饮食", title: "饮食", content: "外食" },
          { key: "b", label: "出行", title: "出行", content: "地铁" },
        ]}
      />,
    );
    const first = screen.getByRole("group", { name: "饮食" });
    const second = screen.getByRole("group", { name: "出行" });
    const panel = first.parentElement!;
    vi.spyOn(first, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, -panel.scrollTop, 100, 120),
    );
    vi.spyOn(second, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, 120 - panel.scrollTop, 100, 120),
    );
    const firstButton = screen.getByRole("button", { name: "饮食" });
    const secondButton = screen.getByRole("button", { name: "出行" });
    const sidebar = firstButton.parentElement!;
    vi.spyOn(sidebar, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 84, 42),
    );
    vi.spyOn(firstButton, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, -sidebar.scrollTop, 84, 42),
    );
    vi.spyOn(secondButton, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, 42 - sidebar.scrollTop, 84, 42),
    );
    fireEvent.click(secondButton);
    expect(panel.scrollTop).toBe(120);
    expect(sidebar.scrollTop).toBe(42);
    panel.scrollTop = 0;
    fireEvent.scroll(panel);
    expect(sidebar.scrollTop).toBe(0);
    expect(screen.getByRole("button", { name: "饮食" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("点击左栏立即更新高亮", () => {
    renderEntryComponent(
      <SectionGridPicker
        sections={[
          { key: "a", label: "饮食", title: "饮食", content: "外食" },
          { key: "b", label: "出行", title: "出行", content: "地铁" },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "出行" }));
    expect(screen.getByRole("button", { name: "出行" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "饮食" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});
