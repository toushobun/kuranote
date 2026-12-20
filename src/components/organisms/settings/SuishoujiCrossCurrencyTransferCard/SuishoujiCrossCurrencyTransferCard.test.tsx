import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { suishoujiCrossCurrencyTransfers } from "test/mocks/suishouji";

import { SuishoujiCrossCurrencyTransferCard } from "./SuishoujiCrossCurrencyTransferCard";

function renderCard(amounts: Map<number, string>) {
  const onChange = vi.fn();
  render(
    <SuishoujiCrossCurrencyTransferCard
      amounts={amounts}
      disabled={false}
      onChange={onChange}
      rows={suishoujiCrossCurrencyTransfers}
    />,
  );
  return onChange;
}

describe("SuishoujiCrossCurrencyTransferCard", () => {
  it("列出转出金额与预填的到账金额，可以修改", () => {
    const onChange = renderCard(new Map([[31, "3017.85"]]));

    expect(screen.getByText("跨币种转账 2 笔")).toBeInTheDocument();
    expect(screen.getByText("转账 第 31 行")).toBeInTheDocument();
    const input = screen.getByRole("textbox", {
      name: "转账 第 31 行的到账金额",
    });
    expect(input).toHaveValue("3017.85");
    fireEvent.change(input, { target: { value: " 3000 " } });
    expect(onChange).toHaveBeenCalledWith(31, "3000");
  });

  it("没有到账金额或金额不对时提示", () => {
    renderCard(new Map([[31, "abc"]]));

    expect(screen.getByText("请填写正确的金额")).toBeInTheDocument();
    expect(screen.getByText("查不到当天汇率，请填写")).toBeInTheDocument();
  });
});
