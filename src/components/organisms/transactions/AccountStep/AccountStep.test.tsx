import { screen, within, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  createEntryCallbacks,
  renderEntryComponent,
  clickEntryButton as click,
  selectEntryAccount as selectAccount,
} from "test/transactionStepFlow";
import {
  flowFixture,
  accountStepFixture,
} from "test/mocks/transactionStepFlow";
import { themeColorTokens } from "theme/themeColorTokens";
import { AccountStep } from "./AccountStep";
import type { AccountStepProps } from "./AccountStep.types";

function setup(overrides: Partial<AccountStepProps> = {}) {
  const callbacks = createEntryCallbacks();
  const props = {
    ...accountStepFixture,
    onSelect: callbacks.onAccountSelect,
    onAddAccount: callbacks.onAddAccount,
    ...overrides,
  };
  const view = renderEntryComponent(<AccountStep {...props} />);
  return { ...view, props };
}
describe("AccountStep", () => {
  it.each([
    { recommendedAccountIds: [] },
    { recommendedAccountIds: ["paypay"] },
  ])("第一个分组标题显示唯一新增入口：%j", ({ recommendedAccountIds }) => {
    setup({ recommendedAccountIds });
    expect(screen.getAllByRole("button", { name: "新增账户" })).toHaveLength(1);
  });
  it("已有账户但无 handler 时隐藏新增入口", () => {
    setup({ onAddAccount: undefined });
    expect(screen.queryByRole("button", { name: "新增账户" })).toBeNull();
  });
  it("推荐账户按传入顺序显示且不重复截取，其他账户按原顺序", () => {
    setup({ recommendedAccountIds: ["paypay", "cash", "cny", "bank"] });
    expect(screen.getByText("推荐账户")).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("radio")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual(["PayPay JPY", "现金 JPY", "招商银行卡 CNY", "乐天银行 JPY"]);
    expect(screen.queryByText("其他账户")).not.toBeInTheDocument();
  });
  it("推荐账户之外的账户按原顺序显示", () => {
    setup({ recommendedAccountIds: ["cny"] });
    expect(screen.getByText("其他账户")).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("radio")
        .map((item) => item.getAttribute("aria-label")),
    ).toEqual(["招商银行卡 CNY", "现金 JPY", "PayPay JPY", "乐天银行 JPY"]);
  });
  it.each([
    { scenario: "没有推荐", recommendedAccountIds: [] },
    {
      scenario: "推荐账户都不可选",
      recommendedAccountIds: ["paypay"],
    },
  ])("$scenario 时保留账户顺序", ({ recommendedAccountIds }) => {
    setup({
      accounts: flowFixture.accounts.filter(({ id }) => id !== "paypay"),
      recommendedAccountIds,
    });
    expect(screen.queryByText("推荐账户")).not.toBeInTheDocument();
    expect(screen.getByText("全部账户")).toBeInTheDocument();
    expect(screen.getAllByRole("radio")[0]).toHaveAttribute(
      "aria-label",
      "现金 JPY",
    );
  });
  it("没有账户时显示新增入口", () => {
    const { props } = setup({ accounts: [] });
    click("新增账户");
    expect(props.onAddAccount).toHaveBeenCalledOnce();
  });
  it("不传新增回调时没有账户也不显示新增入口", () => {
    setup({ accounts: [], onAddAccount: undefined });
    expect(screen.getByText("还没有收支账户")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
  it("显示已有账户的成员和占位持有人名称，兼容旧调用未传持有人", () => {
    setup({
      accounts: [
        {
          ...flowFixture.accounts[0],
          holders: [
            { display_color: "jade", display_name: "我" },
            { display_color: "sakura", display_name: "妻子" },
          ],
        },
        {
          ...flowFixture.accounts[1],
          holders: [{ display_color: null, display_name: "奶奶" }],
        },
        { ...flowFixture.accounts[2], holders: [] },
        { ...flowFixture.accounts[3], holders: undefined },
      ],
    });
    const holderText = (name: string) =>
      within(screen.getByRole("radio", { name })).getByText(/^持有人：/)
        .textContent;
    expect(holderText("现金 JPY")).toBe("持有人：我、妻子");
    expect(holderText("PayPay JPY")).toBe("持有人：奶奶");
    expect(holderText("招商银行卡 CNY")).toBe("持有人：未指定");
    expect(holderText("乐天银行 JPY")).toBe("持有人：未指定");
  });
  it("账户名与成员持有人名按个性色加粗显示，占位持有人与无个性色账户保持默认", () => {
    setup({
      accounts: [
        {
          ...flowFixture.accounts[0],
          color: "jade",
          holders: [
            { display_color: "jade", display_name: "我" },
            { display_color: null, display_name: "奶奶" },
          ],
        },
        { ...flowFixture.accounts[1], color: null },
      ],
    });
    const cash = within(screen.getByRole("radio", { name: "现金 JPY" }));
    expect(
      cash.getByText("现金", { selector: ".MuiListItemText-primary" }),
    ).toHaveStyle({
      color: themeColorTokens.jade.accountText,
      fontWeight: "700",
    });
    expect(cash.getByText("我")).toHaveStyle({
      color: themeColorTokens.jade.accountText,
    });
    expect(cash.getByText("奶奶")).not.toHaveStyle({ fontWeight: "700" });
    expect(
      within(screen.getByRole("radio", { name: "PayPay JPY" })).getByText(
        "PayPay",
        { selector: ".MuiListItemText-primary" },
      ),
    ).not.toHaveStyle({ fontWeight: "700" });
  });
  it("单选账户时通知外部，并按传入的选中账户展示", async () => {
    const { props, rerender } = setup();
    selectAccount();
    await waitFor(() =>
      expect(props.onSelect).toHaveBeenCalledWith(flowFixture.accounts[1]),
    );
    rerender(
      <AccountStep {...props} selectedAccount={flowFixture.accounts[1]} />,
    );
    expect(screen.getByRole("radio", { name: "PayPay JPY" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
  it("已有明细时切换不同币种账户直接生效，不弹确认框", async () => {
    const { props } = setup({ selectedAccount: flowFixture.accounts[1] });
    selectAccount("招商银行卡 CNY");
    await waitFor(() =>
      expect(props.onSelect).toHaveBeenCalledWith(flowFixture.accounts[2]),
    );
    expect(
      screen.queryByText("切换为 招商银行卡 账户？"),
    ).not.toBeInTheDocument();
  });
  it("没有明细时换币种无需确认", async () => {
    const { props } = setup({ selectedAccount: flowFixture.accounts[1] });
    selectAccount("招商银行卡 CNY");
    await waitFor(() =>
      expect(props.onSelect).toHaveBeenCalledWith(flowFixture.accounts[2]),
    );
    expect(
      screen.queryByText("切换为 招商银行卡 账户？"),
    ).not.toBeInTheDocument();
  });
});
