import { describe, expect, it } from "vitest";

import { rowPressColors, rowPressSx, rowPressWithinSx } from "./actionHoverSx";
import { designTokens } from "./theme";

describe("rowPressColors", () => {
  it("按下 / 悬停叠文字色，不用中性灰或主题色", () => {
    const text = designTokens.color.text.primary;
    expect(rowPressColors.pressed).toBe(
      `color-mix(in srgb, ${text} 10%, transparent)`,
    );
    expect(rowPressColors.hover).toBe(
      `color-mix(in srgb, ${text} 5%, transparent)`,
    );
  });
});

describe("rowPressSx", () => {
  it("按下立刻上色、松手淡出", () => {
    expect(rowPressSx["&:active"]).toEqual({
      backgroundColor: rowPressColors.pressed,
      transition: "none",
    });
    expect(rowPressSx.transition).toContain("background-color");
  });
});

describe("rowPressWithinSx", () => {
  it("按下指定子按钮时整行上色", () => {
    const sx: Record<string, unknown> = rowPressWithinSx("> [data-toggle]");
    expect(sx["&:has(> [data-toggle]:active)"]).toEqual({
      backgroundColor: rowPressColors.pressed,
      transition: "none",
    });
    expect(sx["@media (hover: hover)"]).toEqual({
      "&:has(> [data-toggle]:hover)": {
        backgroundColor: rowPressColors.hover,
      },
    });
  });
});
