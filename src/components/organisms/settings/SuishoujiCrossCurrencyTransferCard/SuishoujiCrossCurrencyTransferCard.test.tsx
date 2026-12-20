import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { suishoujiCrossCurrencyTransfers } from "test/mocks/suishouji";

import { SuishoujiCrossCurrencyTransferCard } from "./SuishoujiCrossCurrencyTransferCard";

describe("SuishoujiCrossCurrencyTransferCard", () => {
  it("列出转出金额与按汇率算出的到账金额，查不到汇率时提示", () => {
    render(
      <SuishoujiCrossCurrencyTransferCard
        amounts={new Map([[31, "3017.85"]])}
        rows={suishoujiCrossCurrencyTransfers}
      />,
    );

    expect(screen.getByText("跨币种转账 2 笔")).toBeInTheDocument();
    expect(screen.getByText("转账 第 31 行")).toBeInTheDocument();
    expect(screen.getByText("转出 ¥64,900")).toBeInTheDocument();
    expect(screen.getByText(/到账 .*3,017\.85/)).toBeInTheDocument();
    expect(
      screen.getByText("查不到汇率，请重新选择文件再试"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
