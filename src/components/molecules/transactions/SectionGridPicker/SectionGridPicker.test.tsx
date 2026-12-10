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
    renderEntryComponent(
      <SectionGridPicker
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
    fireEvent.click(screen.getByRole("button", { name: "出行" }));
    expect(panel.scrollTop).toBe(120);
    panel.scrollTop = 0;
    fireEvent.scroll(panel);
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
