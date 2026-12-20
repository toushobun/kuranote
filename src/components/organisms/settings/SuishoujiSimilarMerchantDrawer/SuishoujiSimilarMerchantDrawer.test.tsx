import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { suishoujiSimilarMerchantGroups } from "test/mocks/suishouji";

import { SuishoujiSimilarMerchantDrawer } from "./SuishoujiSimilarMerchantDrawer";

function renderDrawer(selections = new Map<string, string>()) {
  const onConfirm = vi.fn();
  render(
    <SuishoujiSimilarMerchantDrawer
      groups={suishoujiSimilarMerchantGroups}
      onClose={() => {}}
      onConfirm={onConfirm}
      open
      selections={selections}
      sessionId={1}
    />,
  );
  return onConfirm;
}

describe("SuishoujiSimilarMerchantDrawer", () => {
  it("默认不勾选，名称默认选账本里已有的写法，没勾选时不能选名称", () => {
    renderDrawer();

    expect(
      screen.getByRole("checkbox", { name: "合并 西松屋、西松屋1" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("radio", { name: /^西松屋38 笔 · 账本里已有/ }),
    ).toBeChecked();
    expect(screen.getByRole("radio", { name: /^西松屋112 笔/ })).toBeDisabled();
  });

  it("勾选并改名称后确定，只返回勾选的组", () => {
    const onConfirm = renderDrawer();

    fireEvent.click(
      screen.getByRole("checkbox", { name: "合并 鹤桥商店街、鹤桥商店街1" }),
    );
    fireEvent.click(screen.getByRole("radio", { name: /^鹤桥商店街11 笔/ }));
    fireEvent.click(screen.getByRole("button", { name: "确定" }));

    expect(onConfirm).toHaveBeenCalledWith(
      new Map([["鹤桥商店街", "鹤桥商店街1"]]),
    );
  });

  it("已勾选的组带出之前选的名称", () => {
    renderDrawer(new Map([["西松屋", "西松屋1"]]));

    expect(
      screen.getByRole("checkbox", { name: "合并 西松屋、西松屋1" }),
    ).toBeChecked();
    expect(screen.getByRole("radio", { name: /^西松屋112 笔/ })).toBeChecked();
  });
});
