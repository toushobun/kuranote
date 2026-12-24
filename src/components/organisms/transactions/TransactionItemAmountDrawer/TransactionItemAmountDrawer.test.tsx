import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  renderEntryComponent,
  clickEntryButton as click,
} from "test/transactionStepFlow";
import {
  closeAmountDrawer,
  pressItemAmountKey as press,
} from "test/transactionAmountDrawer";
import { receiptSuggestions } from "test/mocks/transactionReceipt";
import { TransactionItemAmountDrawer } from "./TransactionItemAmountDrawer";
function setup(
  currency = "CNY",
  quickAmounts = receiptSuggestions.quickAmounts,
  value = "",
) {
  const props = {
    open: true,
    title: "餐饮 · 午餐",
    categoryId: "lunch",
    currency,
    value,
    quickAmounts,
    onConfirm: vi.fn(),
    onClose: vi.fn(),
  };
  const view = renderEntryComponent(<TransactionItemAmountDrawer {...props} />);
  return { ...props, view };
}
function display() {
  return screen.getByLabelText("计算器显示金额");
}
// 点快捷金额后确定，返回写入的金额。
function confirmQuickAmount(props: ReturnType<typeof setup>, label: string) {
  click(label);
  press("确定");
  return props.onConfirm.mock.lastCall?.[0];
}
describe("TransactionItemAmountDrawer", () => {
  it("仅显示当前币种快捷金额，确认和关闭通知外部", () => {
    const props = setup();
    const dialog = screen.getByRole("dialog", {
      name: "餐饮 · 午餐 的金额",
    });
    expect(dialog).toHaveAttribute("aria-label", "餐饮 · 午餐 的金额");
    expect(
      screen.queryByRole("heading", { name: "餐饮 · 午餐 的金额" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "关闭金额键盘" }),
    ).not.toBeInTheDocument();
    expect(
      dialog.querySelector("[data-bottom-sheet-drag-header]"),
    ).toBeInTheDocument();
    expect(screen.queryByText("上次 ¥498")).not.toBeInTheDocument();
    click("上次 ¥18.5");
    expect(display()).toHaveTextContent("¥ 18.5");
    expect(props.onConfirm).not.toHaveBeenCalled();
    expect(
      within(screen.getByLabelText("金额计算器")).getByRole("button", {
        name: ".",
      }),
    ).toBeEnabled();
    closeAmountDrawer();
    expect(props.onClose).toHaveBeenCalledOnce();
  });
  it("完整标题作为抽屉无障碍名称", () => {
    renderEntryComponent(
      <TransactionItemAmountDrawer
        open
        title="转账手续费"
        titleIsComplete
        currency="JPY"
        value=""
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("dialog", { name: "转账手续费" }),
    ).toBeInTheDocument();
  });
  it("不对传入快捷金额重新排序或截取", () => {
    setup("JPY", [
      {
        categoryId: "lunch",
        currency: "JPY",
        lastAmount: "1",
        frequentAmounts: ["9", "8", "7", "6", "5"],
      },
    ]);
    expect(
      within(screen.getByRole("group", { name: "快捷金额" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["上次 ¥1", "¥9", "¥8", "¥7", "¥6", "¥5"]);
  });

  it("日元快捷金额去掉小数部分", () => {
    const props = setup("JPY", [
      {
        categoryId: "lunch",
        currency: "JPY",
        lastAmount: "498.00",
        frequentAmounts: ["520.00"],
      },
    ]);
    expect(confirmQuickAmount(props, "上次 ¥498")).toBe("498");
    expect(confirmQuickAmount(props, "¥520")).toBe("520");
  });
  it("人民币快捷金额按两位小数精度填入，确定后写入", () => {
    const props = setup("CNY", [
      {
        categoryId: "lunch",
        currency: "CNY",
        lastAmount: "12.5",
        frequentAmounts: ["8"],
      },
    ]);
    expect(confirmQuickAmount(props, "上次 ¥12.5")).toBe("12.5");
    expect(confirmQuickAmount(props, "¥8")).toBe("8");
  });
  it("大金额按钮显示千位分隔符，填入不带分隔符", () => {
    const props = setup("JPY", [
      {
        categoryId: "lunch",
        currency: "JPY",
        lastAmount: "85000.00",
        frequentAmounts: [],
      },
    ]);
    expect(confirmQuickAmount(props, "上次 ¥85,000")).toBe("85000");
  });
  it("格式化后与「上次」相同的常用金额不重复显示", () => {
    setup("JPY", [
      {
        categoryId: "lunch",
        currency: "JPY",
        lastAmount: "498",
        frequentAmounts: ["498.00", "520.00", "520"],
      },
    ]);
    expect(
      within(screen.getByRole("group", { name: "快捷金额" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["上次 ¥498", "¥520"]);
  });

  it("每次打开都从当前金额开始，不保留上次关闭时的草稿", () => {
    const props = setup("JPY", [], "800");
    press("5");
    const closed = { ...props, open: false };
    props.view.rerender(<TransactionItemAmountDrawer {...closed} />);
    props.view.rerender(<TransactionItemAmountDrawer {...props} />);
    expect(display()).toHaveTextContent("¥ 800");
    press("确定");
    expect(props.onConfirm).toHaveBeenLastCalledWith("800", "");
  });

  describe("明细备注", () => {
    function renderWithNote(note: string) {
      const props = { ...setup("JPY", [], "598"), note };
      // 备注在每次打开时读入，所以先关再开。
      props.view.rerender(
        <TransactionItemAmountDrawer {...props} open={false} />,
      );
      props.view.rerender(<TransactionItemAmountDrawer {...props} />);
      return props;
    }

    it("不传 note 时不显示备注输入框", () => {
      setup();
      expect(screen.queryByLabelText("明细备注")).not.toBeInTheDocument();
    });

    it("备注和金额一起点「确定」才写入，前后空白去掉", () => {
      const props = renderWithNote("牛すき焼き重");
      const input = screen.getByLabelText("明细备注");
      expect(input).toHaveValue("牛すき焼き重");
      fireEvent.change(input, { target: { value: "  オムライス弁当 " } });
      expect(props.onConfirm).not.toHaveBeenCalled();
      press("确定");
      expect(props.onConfirm).toHaveBeenLastCalledWith("598", "オムライス弁当");
    });

    it("关闭后再打开回到原来的备注", () => {
      const props = renderWithNote("牛すき焼き重");
      fireEvent.change(screen.getByLabelText("明细备注"), {
        target: { value: "改过" },
      });
      props.view.rerender(
        <TransactionItemAmountDrawer {...props} open={false} />,
      );
      props.view.rerender(<TransactionItemAmountDrawer {...props} />);
      expect(screen.getByLabelText("明细备注")).toHaveValue("牛すき焼き重");
    });
  });
});
