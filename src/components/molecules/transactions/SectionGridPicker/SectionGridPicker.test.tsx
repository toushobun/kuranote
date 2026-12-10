import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderEntryComponent } from "test/transactionStepFlow";
import { getActiveSectionIndex, SectionGridPicker } from "./SectionGridPicker";

describe("SectionGridPicker", () => {
  it("按滚动位置选择当前最上方的段", () => {
    expect(getActiveSectionIndex([0, 120, 300], 119)).toBe(1);
    expect(getActiveSectionIndex([0, 120, 300], 250)).toBe(1);
    expect(getActiveSectionIndex([0, 120, 300], 300)).toBe(2);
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
