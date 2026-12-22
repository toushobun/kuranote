import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { designTokens } from "theme/theme";

import { DataItemCardList } from "./DataItemCardList";

afterEach(() => {
  cleanup();
});

describe("DataItemCardList", () => {
  it("卡片之间使用共用的列表间距", () => {
    render(
      <DataItemCardList data-testid="list">
        <div>A</div>
        <div>B</div>
      </DataItemCardList>,
    );

    expect(screen.getByTestId("list")).toHaveStyle({
      gap: `${designTokens.spacing.listItemGap * 8}px`,
    });
  });

  it("可以追加自定义样式", () => {
    render(<DataItemCardList data-testid="list" sx={{ mt: 1 }} />);

    expect(screen.getByTestId("list")).toHaveStyle({ marginTop: "8px" });
  });
});
