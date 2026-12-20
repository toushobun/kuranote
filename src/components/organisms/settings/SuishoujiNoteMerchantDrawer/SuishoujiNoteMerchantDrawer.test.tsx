import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  suishoujiKnownNoteMerchants,
  suishoujiNoteMerchantGroups,
} from "test/mocks/suishouji";

import { SuishoujiNoteMerchantDrawer } from "./SuishoujiNoteMerchantDrawer";

function renderDrawer() {
  const onConfirm = vi.fn();
  render(
    <SuishoujiNoteMerchantDrawer
      accepted={suishoujiKnownNoteMerchants}
      groups={suishoujiNoteMerchantGroups}
      onClose={vi.fn()}
      onConfirm={onConfirm}
      open
      sessionId={1}
    />,
  );
  return onConfirm;
}

function checkbox(name: string) {
  return screen.getByRole("checkbox", { name: `把「${name}」当作商家` });
}

function confirm() {
  fireEvent.click(screen.getByRole("button", { name: "确定" }));
}

describe("SuishoujiNoteMerchantDrawer", () => {
  it("认识的商家默认勾选，可能是商家默认不勾", () => {
    renderDrawer();

    expect(screen.getByText("认识的商家")).toBeInTheDocument();
    expect(screen.getByText("可能是商家（共 6 笔）")).toBeInTheDocument();
    expect(checkbox("肯德基")).toBeChecked();
    expect(checkbox("新天地")).not.toBeChecked();
    expect(
      screen.getByText("「新天地，雪糕」→ 备注「雪糕」"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "修改商家名：肯德基" }),
    ).not.toBeInTheDocument();
  });

  it("勾选后点确定带回采用的商家", () => {
    const onConfirm = renderDrawer();

    fireEvent.click(checkbox("肯德基"));
    fireEvent.click(checkbox("新天地"));
    confirm();

    expect(onConfirm).toHaveBeenCalledWith(
      new Map([
        ["ニトリ", "ニトリ"],
        ["新天地", "新天地"],
      ]),
    );
  });

  it("全选、全不选只作用于可能是商家", () => {
    const onConfirm = renderDrawer();

    fireEvent.click(screen.getByRole("button", { name: "全选" }));
    expect(checkbox("鹤桥商业街")).toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "全不选" }));
    confirm();

    expect(onConfirm).toHaveBeenCalledWith(suishoujiKnownNoteMerchants);
  });

  it("改名后自动勾选，空名字提示错误", async () => {
    const onConfirm = renderDrawer();

    fireEvent.click(
      screen.getByRole("button", { name: "修改商家名：鹤桥商业街" }),
    );
    const dialog = screen.getByRole("dialog", { name: "修改商家名" });
    const input = within(dialog).getByRole("textbox", { name: "商家名" });
    fireEvent.change(input, { target: { value: " " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "确定" }));
    expect(within(dialog).getByText("商家名不能为空")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "鹤桥" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "确定" }));
    expect(
      await screen.findByRole("checkbox", { name: "把「鹤桥」当作商家" }),
    ).toBeChecked();
    confirm();

    expect(onConfirm).toHaveBeenCalledWith(
      new Map([...suishoujiKnownNoteMerchants, ["鹤桥商业街", "鹤桥"]]),
    );
  });
});
