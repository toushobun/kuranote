import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import {
  ExpandableGroupCard,
  ExpandableGroupEmptyText,
} from "./ExpandableGroupCard";

function Harness({ dropTarget = false }: { dropTarget?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <ExpandableGroupCard
      dropTarget={dropTarget}
      expanded={expanded}
      icon={null}
      name="餐饮"
      onToggle={() => setExpanded((value) => !value)}
    >
      <ExpandableGroupEmptyText>还没有小分类</ExpandableGroupEmptyText>
    </ExpandableGroupCard>
  );
}

describe("ExpandableGroupCard", () => {
  it("点标题行展开显示内容，收起后不再渲染", async () => {
    render(<Harness />);

    expect(screen.queryByText("还没有小分类")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "展开餐饮" }));
    expect(screen.getByText("还没有小分类")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "收起餐饮" }));
    await waitFor(() => expect(screen.queryByText("还没有小分类")).toBeNull());
  });

  it("有东西拖到卡片上时标记为放置目标", () => {
    const { container } = render(<Harness dropTarget />);
    expect(container.querySelector("[data-drop-target]")).not.toBeNull();
  });
});
