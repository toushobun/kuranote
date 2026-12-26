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
const radioLabels = () =>
  screen.getAllByRole("radio").map((item) => item.getAttribute("aria-label"));

describe("AccountStep", () => {
  it("左栏按账户类型分组（只列有账户的类型），网格内保留原顺序", () => {
    setup({ recommendedAccountIds: [] });
    expect(
      screen.getAllByRole("button").map((item) => item.textContent),
    ).toEqual(["现金", "银行卡", "电子钱包"]);
    expect(radioLabels()).toEqual([
      "现金 JPY",
      "招商银行卡 CNY",
      "乐天银行 JPY",
      "PayPay JPY",
    ]);
  });
  it("推荐账户按传入顺序排在最前，不存在的账户跳过", () => {
    setup({ recommendedAccountIds: ["paypay", "missing", "cny"] });
    expect(screen.getAllByRole("button")[0]).toHaveTextContent("推荐");
    expect(radioLabels().slice(0, 3)).toEqual([
      "推荐 PayPay JPY",
      "推荐 招商银行卡 CNY",
      "现金 JPY",
    ]);
  });
  it("推荐账户都不可选时不显示推荐分组", () => {
    setup({
      accounts: flowFixture.accounts.filter(({ id }) => id !== "paypay"),
      recommendedAccountIds: ["paypay"],
    });
    expect(screen.queryByRole("button", { name: "推荐" })).toBeNull();
    expect(radioLabels()[0]).toBe("现金 JPY");
  });
  it("已有账户时网格内不放新增入口（新增在抽屉设置菜单）", () => {
    setup();
    expect(screen.queryByRole("button", { name: "新增账户" })).toBeNull();
  });
  it("账户有多个币种时格子写币种，只有一个币种时不写", () => {
    const { rerender, props } = setup();
    expect(
      within(screen.getByRole("radio", { name: "现金 JPY" })).getByText("JPY"),
    ).toBeInTheDocument();
    rerender(
      <AccountStep
        {...props}
        accounts={flowFixture.accounts.filter(
          ({ currency }) => currency === "JPY",
        )}
      />,
    );
    expect(
      within(screen.getByRole("radio", { name: "现金 JPY" })).queryByText(
        "JPY",
      ),
    ).toBeNull();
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
  it("账户名按个性色加粗显示，不写持有人，无个性色账户保持默认", () => {
    setup({
      accounts: [
        { ...flowFixture.accounts[0], color: "jade" },
        { ...flowFixture.accounts[1], color: null },
      ],
    });
    const cash = within(screen.getByRole("radio", { name: "现金 JPY" }));
    expect(cash.getByText("现金", { selector: "p" })).toHaveStyle({
      color: themeColorTokens.jade.accountText,
      fontWeight: "700",
    });
    expect(cash.queryByText("我")).toBeNull();
    expect(
      within(screen.getByRole("radio", { name: "PayPay JPY" })).getByText(
        "PayPay",
        { selector: "p" },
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
