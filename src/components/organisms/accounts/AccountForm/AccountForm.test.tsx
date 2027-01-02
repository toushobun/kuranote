import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  accountHolderOptionsFixture,
  accountPlaceholderHolderOptionsFixture,
  createMemberAccountHolder,
  createPlaceholderAccountHolder,
  inactiveAccountHolderOptionFixture,
} from "test/mocks/accountHolders";
import { bankAccountFixture } from "test/mocks/accounts";
import { expectFirstVisibleStackChildHasNoTopMargin } from "test/formStackSpacing";
import type { Account } from "types/accounts";

import { AccountForm } from "./AccountForm";

function renderAccountForm(
  props: Partial<ComponentProps<typeof AccountForm>> = {},
) {
  const action = vi.fn(async (formData: FormData) => {
    void formData;
  });
  const renderForm = (formProps: typeof props) => (
    <AccountForm
      action={action}
      defaultCurrency="JPY"
      holderOptions={accountHolderOptionsFixture}
      placeholderHolderOptions={accountPlaceholderHolderOptionsFixture}
      {...formProps}
    />
  );
  const view = render(renderForm(props));
  return {
    action,
    /** 保留表单状态，只换传入的 props（例如刷新后收到新的账户）。 */
    rerender: (nextProps: typeof props) =>
      view.rerender(renderForm({ ...props, ...nextProps })),
  };
}

function fillCreditCard() {
  fireEvent.change(screen.getByLabelText(/账户名称/), {
    target: { value: "楽天カード" },
  });
  fireEvent.click(screen.getByRole("radio", { name: "信用卡" }));
  fireEvent.change(screen.getByLabelText("初始金额"), {
    target: { value: "-12800" },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "妻子" }));
}

describe("AccountForm", () => {
  it("从记账进入新增账户时首张卡片没有额外上边距", () => {
    renderAccountForm({ returnTo: "/transactions/new" });

    expectFirstVisibleStackChildHasNoTopMargin(
      document.querySelector('input[name="returnTo"]')?.closest("form"),
    );
  });

  it("新增账户时没有停用开关", () => {
    renderAccountForm();
    expect(screen.queryByRole("switch", { name: "停用账户" })).toBeNull();
  });

  it("没有独立预览卡，网址位于名称与类型之间", () => {
    renderAccountForm({ fetchIconAction: vi.fn() });
    const name = screen.getByLabelText(/账户名称/);
    const website = screen.getByLabelText("网址（可选）");
    const type = screen.getByRole("radio", { name: "现金" });

    expect(screen.queryByText("预览")).not.toBeInTheDocument();
    expect(
      name.compareDocumentPosition(website) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      website.compareDocumentPosition(type) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("button", { name: "获取图标" })).toBeDisabled();
  });

  it("只有点击才获取，显示获取中和成功状态，并可以改回文字图标", async () => {
    const iconUrl = "https://example.com/icon.png";
    const fetchIconAction = vi.fn(async () => ({ iconUrl }));
    const { action } = renderAccountForm({ fetchIconAction });
    fillCreditCard();
    fireEvent.change(screen.getByLabelText("网址（可选）"), {
      target: { value: "https://example.com" },
    });
    expect(fetchIconAction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "获取图标" }));
    expect(screen.getByRole("status")).toHaveTextContent("正在获取网站图标");
    expect(await screen.findByText("已获取图标")).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "改用文字图标" }));
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "保存账户" }));
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(action.mock.calls[0]?.[0].get("previewIconUrl")).toBe("");
  });

  it("显示获取失败的原因，仍可保存网址", async () => {
    const { action } = renderAccountForm({
      fetchIconAction: async () => ({ error: "网址不能指向本机或内部网络。" }),
    });
    fillCreditCard();
    fireEvent.change(screen.getByLabelText("网址（可选）"), {
      target: { value: "https://example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "获取图标" }));
    expect(await screen.findByText("没有获取到图标")).toBeInTheDocument();
    expect(
      screen.getByText("网址不能指向本机或内部网络。"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "保存账户" }));
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(action.mock.calls[0]?.[0].get("websiteUrl")).toBe(
      "https://example.com",
    );
    expect(action.mock.calls[0]?.[0].get("previewIconUrl")).toBe("");
  });

  it("已保存的图片加载失败时回退到文字头像，不提示获取失败", () => {
    const fetchIconAction = vi.fn();
    const onDirtyChange = vi.fn();
    renderAccountForm({
      account: {
        ...bankAccountFixture,
        website_url: "https://example.com",
        icon_url: "https://example.com/icon.png",
      },
      fetchIconAction,
      onDirtyChange,
    });
    fireEvent.error(
      document.querySelector('img[src="https://example.com/icon.png"]')!,
    );

    expect(screen.getByText("三菱")).toBeInTheDocument();
    expect(screen.queryByText("没有获取到图标")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "改用文字图标" })).toBeEnabled();
    expect(fetchIconAction).not.toHaveBeenCalled();
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  });

  it("修改网址会清空已有图标并标记表单已修改", () => {
    const onDirtyChange = vi.fn();
    renderAccountForm({
      account: {
        ...bankAccountFixture,
        website_url: "https://example.com",
        icon_url: "https://example.com/icon.png",
      },
      fetchIconAction: vi.fn(),
      onDirtyChange,
    });
    expect(screen.getByText("已获取图标")).toBeInTheDocument();
    const website = screen.getByLabelText("网址（可选）");
    fireEvent.change(website, { target: { value: "https://example.org" } });
    fireEvent.change(website, { target: { value: "https://example.com" } });
    expect(screen.queryByText("已获取图标")).not.toBeInTheDocument();
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
  });

  it("切换货币时更新金额输入的币种", () => {
    renderAccountForm();

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "货币" }));
    fireEvent.click(screen.getByRole("option", { name: "USD 美元" }));

    expect(screen.getByLabelText("初始金额")).toHaveAttribute(
      "data-amount-currency",
      "USD",
    );
  });

  it("提交名称、类型、货币、初始金额与持有人", async () => {
    const { action } = renderAccountForm();

    fillCreditCard();
    fireEvent.click(screen.getByRole("button", { name: "保存账户" }));

    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    const formData = action.mock.calls[0]?.[0];
    expect(formData?.get("name")).toBe("楽天カード");
    expect(formData?.get("type")).toBe("credit_card");
    expect(formData?.get("currency")).toBe("JPY");
    expect(formData?.get("initialBalance")).toBe("-12800");
    expect(formData?.getAll("holderUserIds")).toEqual([
      accountHolderOptionsFixture[1]?.user_id,
    ]);
    expect(formData?.get("holderPlaceholderId")).toBeNull();
    expect(formData?.get("returnTo")).toBeNull();
  });

  it("未选择账户类型时由浏览器校验拦截提交", () => {
    renderAccountForm();

    expect(screen.getByRole("radio", { name: "现金" })).toBeRequired();
  });

  it("没有 returnTo 时取消回到账户管理", () => {
    renderAccountForm();
    expect(screen.getByRole("link", { name: "取消" })).toHaveAttribute(
      "href",
      "/accounts",
    );
  });

  it("带 returnTo 时取消回到来源页并随表单提交", async () => {
    const returnTo = "/transactions/new?method=standard";
    const { action } = renderAccountForm({ returnTo });

    expect(screen.getByRole("link", { name: "取消" })).toHaveAttribute(
      "href",
      returnTo,
    );
    fillCreditCard();
    fireEvent.click(screen.getByRole("button", { name: "保存账户" }));

    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(action.mock.calls[0]?.[0].get("returnTo")).toBe(returnTo);
  });

  it("提交中按钮显示加载且不可再次点击", () => {
    renderAccountForm({ pending: true });

    expect(screen.getByRole("button", { name: "保存中…" })).toBeDisabled();
  });
});

const [me, wife] = accountHolderOptionsFixture;

function renderEditForm(account: Partial<Account> = {}) {
  return renderAccountForm({ account: { ...bankAccountFixture, ...account } });
}

async function submitEditForm(
  action: ReturnType<typeof renderEditForm>["action"],
) {
  fireEvent.click(screen.getByRole("button", { name: "保存修改" }));
  await waitFor(() => expect(action).toHaveBeenCalledOnce());
  return action.mock.calls[0]![0];
}

describe("AccountForm 编辑", () => {
  it("打开停用开关后随表单提交停用状态（#1597）", async () => {
    const { action } = renderEditForm();
    const toggle = screen.getByRole("switch", { name: "停用账户" });
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);

    const formData = await submitEditForm(action);
    expect(formData.get("isDisabled")).toBe("true");
  });

  it("已停用的账户关掉开关即重新启用", async () => {
    const { action } = renderEditForm({ is_disabled: true });
    fireEvent.click(screen.getByRole("switch", { name: "停用账户" }));

    const formData = await submitEditForm(action);
    expect(formData.get("isDisabled")).toBe("false");
  });

  it("卡号后四位随表单提交，改成现金时不显示也不提交（#1583）", async () => {
    const { action } = renderEditForm({
      card_last_digits: ["6337"],
      type: "credit_card",
    });
    expect(screen.getByText("•••• 6337")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "现金" }));
    expect(screen.queryByLabelText("卡号后四位")).toBeNull();

    const formData = await submitEditForm(action);
    expect(formData.getAll("cardLastDigits")).toEqual([]);
  });

  it("编辑时填了卡号后四位一起保存", async () => {
    const { action } = renderEditForm({ type: "credit_card" });
    fireEvent.change(screen.getByLabelText("卡号后四位"), {
      target: { value: "1024" },
    });

    const formData = await submitEditForm(action);
    expect(formData.getAll("cardLastDigits")).toEqual(["1024"]);
  });

  it("编辑账户时首张卡片没有额外上边距", () => {
    renderEditForm();

    expectFirstVisibleStackChildHasNoTopMargin(
      document.querySelector('input[name="accountId"]')?.closest("form"),
    );
  });

  it("以当前值填入表单，余额为当前余额", () => {
    renderEditForm();

    expect(screen.getByLabelText(/账户名称/)).toHaveValue("三菱UFJ银行");
    expect(screen.getByRole("radio", { name: "银行卡" })).toBeChecked();
    expect(screen.getByLabelText("当前余额")).toHaveValue("85000");
    expect(screen.getByRole("checkbox", { name: "我" })).toBeChecked();
  });

  it("余额未变化时不提交目标余额，也不显示备注", async () => {
    const { action } = renderEditForm();

    expect(screen.queryByLabelText("余额调整备注")).toBeNull();
    const formData = await submitEditForm(action);
    expect(formData.get("accountId")).toBe(bankAccountFixture.id);
    expect(formData.get("name")).toBe("三菱UFJ银行");
    expect(formData.get("type")).toBe("bank");
    expect(formData.get("currency")).toBe("JPY");
    expect(formData.has("targetBalance")).toBe(false);
    expect(formData.has("initialBalance")).toBe(false);
    expect(formData.getAll("holderUserIds")).toEqual([me!.user_id]);
  });

  it("修改余额后显示增减差值，提交目标余额与备注", async () => {
    const { action } = renderEditForm();

    fireEvent.change(screen.getByLabelText("当前余额"), {
      target: { value: "80000" },
    });
    expect(screen.getByText("将减少 ¥5,000")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("余额调整备注"), {
      target: { value: "对账" },
    });

    const formData = await submitEditForm(action);
    expect(formData.get("targetBalance")).toBe("80000");
    expect(formData.get("balanceAdjustmentNote")).toBe("对账");
  });

  it("恢复原余额后隐藏差值与备注", () => {
    renderEditForm();
    const balance = screen.getByLabelText("当前余额");

    fireEvent.change(balance, { target: { value: "90000" } });
    expect(screen.getByText("将增加 ¥5,000")).toBeInTheDocument();
    fireEvent.change(balance, { target: { value: "85000" } });

    expect(screen.queryByText(/将增加/)).toBeNull();
    expect(screen.queryByLabelText("余额调整备注")).toBeNull();
  });

  describe("页面停留期间账户余额被外部改变", () => {
    const refreshedAccount = { ...bankAccountFixture, current_balance: 90000 };

    it("没改过余额时跟着最新余额，保存不提交目标余额", async () => {
      const onDirtyChange = vi.fn();
      const { action, rerender } = renderAccountForm({
        account: bankAccountFixture,
        onDirtyChange,
      });

      rerender({ account: refreshedAccount });

      expect(screen.getByLabelText("当前余额")).toHaveValue("90000");
      expect(screen.queryByText(/将减少|将增加/)).toBeNull();
      expect(onDirtyChange).toHaveBeenLastCalledWith(false);
      const formData = await submitEditForm(action);
      expect(formData.has("targetBalance")).toBe(false);
    });

    it("改过的目标余额保留，并按最新余额重新计算差值", async () => {
      const { action, rerender } = renderEditForm();
      fireEvent.change(screen.getByLabelText("当前余额"), {
        target: { value: "80000" },
      });

      rerender({ account: refreshedAccount });

      expect(screen.getByLabelText("当前余额")).toHaveValue("80000");
      expect(screen.getByText("将减少 ¥10,000")).toBeInTheDocument();
      const formData = await submitEditForm(action);
      expect(formData.get("targetBalance")).toBe("80000");
    });
  });

  it("无效余额时由任何入口提交都被拦下，不会只保存其他字段", () => {
    const { action } = renderEditForm();
    fireEvent.change(screen.getByLabelText("当前余额"), {
      target: { value: "abc" },
    });

    fireEvent.submit(
      screen.getByRole("button", { name: "保存修改" }).closest("form")!,
    );

    expect(action).not.toHaveBeenCalled();
  });

  it("无效余额时提示并禁止保存", () => {
    renderEditForm();

    fireEvent.change(screen.getByLabelText("当前余额"), {
      target: { value: "12.345" },
    });

    expect(
      screen.getByText("请输入最多两位小数的有效余额。"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "保存修改" })).toBeDisabled();
  });

  it("已有交易时禁用币种并说明原因，仍提交当前币种", async () => {
    const { action } = renderEditForm({ has_transactions: true });

    expect(screen.getByRole("combobox", { name: "货币" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(
      screen.getByText("该账户已有交易记录，不能修改币种。"),
    ).toBeInTheDocument();
    const formData = await submitEditForm(action);
    expect(formData.getAll("currency")).toEqual(["JPY"]);
    const currencyField = screen
      .getByRole("combobox", { name: "货币" })
      .closest(".MuiFormControl-root");
    const marginLeft = window.getComputedStyle(currencyField!).marginLeft;
    expect(Number.parseFloat(marginLeft) || 0).toBe(0);
  });

  it("账户币种不在常见清单里时也显示为当前币种", () => {
    renderEditForm({ currency: "HKD" });

    expect(screen.getByRole("combobox", { name: "货币" })).toHaveTextContent(
      "HKD",
    );
  });

  it("没有交易时可以修改币种且不显示说明", () => {
    renderEditForm();

    expect(screen.getByRole("combobox", { name: "货币" })).not.toHaveAttribute(
      "aria-disabled",
    );
    expect(screen.queryByText("该账户已有交易记录，不能修改币种。")).toBeNull();
  });

  describe("非活跃成员持有人", () => {
    function renderWithInactiveHolder() {
      return renderEditForm({
        holders: [
          createMemberAccountHolder(inactiveAccountHolderOptionFixture),
        ],
      });
    }

    function getPreservedCheckbox() {
      return screen.getByRole("checkbox", { name: "前成员（非活跃）" });
    }

    it("不选新持有人时显示为选中且不可操作，保存不提交持有人（由数据库保留）", async () => {
      const { action } = renderWithInactiveHolder();

      expect(getPreservedCheckbox()).toBeChecked();
      expect(getPreservedCheckbox()).toBeDisabled();

      const formData = await submitEditForm(action);
      expect(formData.getAll("holderUserIds")).toEqual([]);
      expect(formData.get("holderPlaceholderId")).toBeNull();
    });

    it("选了新成员时原持有人显示为未选中", async () => {
      const { action } = renderWithInactiveHolder();

      fireEvent.click(screen.getByRole("checkbox", { name: "妻子" }));

      expect(getPreservedCheckbox()).not.toBeChecked();
      const formData = await submitEditForm(action);
      expect(formData.getAll("holderUserIds")).toEqual([wife!.user_id]);
    });

    it("选了待邀请成员时提交占位 ID", async () => {
      const { action } = renderWithInactiveHolder();

      fireEvent.click(screen.getByRole("checkbox", { name: "奶奶" }));

      expect(getPreservedCheckbox()).not.toBeChecked();
      const formData = await submitEditForm(action);
      expect(formData.get("holderPlaceholderId")).toBe(
        accountPlaceholderHolderOptionsFixture[0]!.placeholder_id,
      );
      expect(formData.getAll("holderUserIds")).toEqual([]);
    });

    it("取消新选择后恢复原持有人选中状态", () => {
      renderWithInactiveHolder();
      const wifeCheckbox = screen.getByRole("checkbox", { name: "妻子" });

      fireEvent.click(wifeCheckbox);
      fireEvent.click(wifeCheckbox);

      expect(getPreservedCheckbox()).toBeChecked();
    });
  });

  describe("占位持有人", () => {
    const placeholderHolder = createPlaceholderAccountHolder();

    it("不改持有人直接保存时仍提交该占位 ID", async () => {
      const { action } = renderEditForm({ holders: [placeholderHolder] });

      expect(screen.getByRole("checkbox", { name: "奶奶" })).toBeChecked();
      const formData = await submitEditForm(action);
      expect(formData.get("holderPlaceholderId")).toBe(
        placeholderHolder.placeholder_id,
      );
      expect(formData.getAll("holderUserIds")).toEqual([]);
    });

    it("当前占位暂不在候选中时仍补入选项并原样提交", async () => {
      const holder = createPlaceholderAccountHolder({
        display_name: "外婆",
        placeholder_id: "00000000-0000-4000-8000-000000000062",
      });
      const { action } = renderEditForm({ holders: [holder] });

      expect(screen.getByRole("checkbox", { name: "外婆" })).toBeChecked();
      const formData = await submitEditForm(action);
      expect(formData.get("holderPlaceholderId")).toBe(holder.placeholder_id);
    });

    it("可以从占位改为真实成员或无持有人", async () => {
      const { action } = renderEditForm({ holders: [placeholderHolder] });

      fireEvent.click(screen.getByRole("checkbox", { name: "妻子" }));
      expect(screen.getByRole("checkbox", { name: "奶奶" })).not.toBeChecked();
      fireEvent.click(screen.getByRole("checkbox", { name: "妻子" }));

      const formData = await submitEditForm(action);
      expect(formData.get("holderPlaceholderId")).toBeNull();
      expect(formData.getAll("holderUserIds")).toEqual([]);
    });
  });

  it("取消回到账户管理", () => {
    renderEditForm();

    expect(screen.getByRole("link", { name: "取消" })).toHaveAttribute(
      "href",
      "/accounts",
    );
  });
});
