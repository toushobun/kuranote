import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { makeSuishoujiNoMerchantRows } from "test/mocks/suishouji";

import { SuishoujiMerchantCard } from "./SuishoujiMerchantCard";

function renderCard(
  props: Partial<Parameters<typeof SuishoujiMerchantCard>[0]> = {},
) {
  const handlers = { onAdjust: vi.fn(), onModeChange: vi.fn() };
  render(
    <SuishoujiMerchantCard
      candidateCount={3}
      columnCount={504}
      mode="import"
      noMerchantRows={makeSuishoujiNoMerchantRows(8)}
      noteCount={27}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

describe("SuishoujiMerchantCard", () => {
  it("显示三类笔数，点「调整」打开备注商家", () => {
    const { onAdjust } = renderCard();

    expect(screen.getByText("504 笔")).toBeInTheDocument();
    expect(screen.getByText("27 笔")).toBeInTheDocument();
    expect(screen.getByText("8 笔")).toBeInTheDocument();
    expect(
      screen.getByText("其中 3 笔的备注里可能有商家，点「调整」确认"),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "从备注识别出商家：调整" }),
    );
    expect(onAdjust).toHaveBeenCalled();
  });

  it("有写法相近的商家时显示组数与合并进度，可打开调整", () => {
    const onSimilarAdjust = vi.fn();
    renderCard({
      similar: { groupCount: 3, mergedCount: 2, onAdjust: onSimilarAdjust },
    });

    expect(screen.getByText("3 组")).toBeInTheDocument();
    expect(
      screen.getByText("已合并 2 组，还有 1 组没合并"),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "写法相近的商家：调整" }),
    );
    expect(onSimilarAdjust).toHaveBeenCalled();
  });

  it("备注里没有商家时不显示「调整」", () => {
    renderCard({ candidateCount: 0, noteCount: 0 });

    expect(
      screen.queryByRole("button", { name: /调整/ }),
    ).not.toBeInTheDocument();
  });

  it("选择处理方式", () => {
    const { onModeChange } = renderCard();

    fireEvent.click(
      screen.getByRole("radio", { name: "先不导入，我去文件里补上商家" }),
    );
    expect(onModeChange).toHaveBeenCalledWith("fix");
  });

  it("去文件里补商家时先列 5 行，可显示全部", () => {
    renderCard({ mode: "fix" });

    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "显示全部 8 笔" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    expect(screen.getByText("支出 第 9 行")).toBeInTheDocument();
  });

  it("都有商家时不显示处理方式", () => {
    renderCard({ noMerchantRows: [] });

    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
  });
});
