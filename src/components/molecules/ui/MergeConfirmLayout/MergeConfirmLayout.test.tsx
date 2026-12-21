import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MergeConfirmLayout } from "./MergeConfirmLayout";

afterEach(cleanup);

describe("MergeConfirmLayout", () => {
  it("显示两边、二选一和说明，选择后通知调用方", () => {
    const onChoiceChange = vi.fn();
    render(
      <MergeConfirmLayout
        badge={<span>预设</span>}
        choiceTitle="合并后保留"
        choices={[
          { label: "甲", value: "a" },
          { label: "乙", value: "b" },
        ]}
        notes={["记录会改到甲", "不能撤销"]}
        onChoiceChange={onChoiceChange}
        source={{ avatar: <span>A</span>, caption: "3 笔", name: "甲方" }}
        target={{ avatar: <span>B</span>, caption: "5 笔", name: "乙方" }}
        value="a"
      />,
    );

    expect(screen.getByText("预设")).toBeInTheDocument();
    expect(screen.getByText("甲方")).toBeInTheDocument();
    expect(screen.getByText("5 笔")).toBeInTheDocument();
    expect(
      screen.getByRole("radiogroup", { name: "合并后保留" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "甲" })).toBeChecked();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);

    fireEvent.click(screen.getByRole("radio", { name: "乙" }));
    expect(onChoiceChange).toHaveBeenCalledWith("b");
  });
});
