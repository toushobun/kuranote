import {
  offsetEntry,
  offsetItemsOptions,
} from "test/mocks/transactionOffsetEntry";
import { StrictMode } from "react";
import { setupGuardHistoryMock, backFromGuard } from "test/mockGuardHistory";
setupGuardHistoryMock();
import type { TransactionFormInitialValues } from "organisms/transactions/TransactionForm/TransactionForm.types";
import type {
  TransactionLinkCandidatePageInput,
  TransactionRefundCandidate,
} from "types/transactions";
import { expectInBodyPortal } from "test/bodyPortal";
import { ReceiptCreationProvider } from "organisms/transactions/ReceiptCreationProvider/ReceiptCreationProvider";
import {
  receiptCreationData,
  receiptCategoryCreationData,
  createReceiptCategory,
  receiptCreationPayments,
  expectCreatedReceiptPayment,
  submitReceiptCreation,
  openPickerMenuItem,
  waitMerchantDrawerClosed,
} from "test/receiptCreation";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  renderTransactionFlow as setup,
  renderEntryComponent,
  addEntryPaymentAccount,
  clickEntryButton as click,
  selectEntryAccount as selectAccount,
  selectEntryMerchant,
} from "test/transactionStepFlow";
import {
  expectAutomaticNotice,
  expectNoPaymentRow,
  expectSuggestionsLoadingRows,
  receiptLine,
} from "test/transactionConfirmStep";
import {
  closeAmountDrawer,
  pressItemAmountKey,
} from "test/transactionAmountDrawer";
import {
  filledItems,
  receiptFlowFixture,
  receiptItemsOptions,
  receiptSuggestions,
} from "test/mocks/transactionReceipt";
import { flowFixture } from "test/mocks/transactionStepFlow";
import { TransactionStepFlow } from "./TransactionStepFlow";
import type {
  ItemsStepOptions,
  TransactionStepFlowProps,
} from "./TransactionStepFlow.types";
import { quickRouteSuggestionTimeoutMs } from "./useTransactionStepFlow";
import {
  loadCandidatePage,
  loadReimbursementPage,
  selectedCandidate,
} from "../TransactionLinkCandidatePanel/transactionLinkCandidateFixtures";

const quickSuggestions = {
  ...receiptSuggestions,
  recommendedAccountIds: ["paypay", "cash"],
};
const lifeSuggestions = {
  ...quickSuggestions,
  automaticCategoryIds: ["storage"],
  recommendedAccountIds: ["cash"],
};
const emptySuggestions = {
  recommendedAccountIds: [],
  automaticCategoryIds: [],
  quickAmounts: [],
};
function quickSetup(overrides: Partial<TransactionStepFlowProps> = {}) {
  return setup({
    suggestionsMerchantId: "seven",
    suggestions: quickSuggestions,
    itemsOptions: receiptItemsOptions,
    ...overrides,
  });
}
function heading(name: string) {
  return screen.queryByRole("heading", { name });
}
function merchantDrawerOpen() {
  return !!screen.queryByRole("textbox", { name: "搜索商家" });
}
function saveButton() {
  return screen.getByRole("button", { name: "保存记账" });
}
// 快速路线等待建议超时后进入小票；测试中用假计时器推进。
function waitQuickRouteTimeout(ms = quickRouteSuggestionTimeoutMs) {
  act(() => vi.advanceTimersByTime(ms));
}
// 小票里添加一条午餐明细，不填金额直接关闭金额键盘。
async function addLunchItem() {
  click("添加明细");
  await screen.findByRole("button", { name: "午餐", pressed: true });
  click("确定");
  await screen.findByLabelText("金额计算器");
  closeAmountDrawer();
  await waitKeypadClosed();
}
// 编辑第 1 条明细（午餐）并保存；金额为空，关闭随后弹出的金额键盘。
async function editLunchItem(change: () => void | Promise<void>) {
  click("编辑明细 1");
  await screen.findByRole("button", { name: "保存修改" });
  await change();
  click("保存修改");
  await screen.findByLabelText("金额计算器");
  closeAmountDrawer();
  await waitKeypadClosed();
}
function changeLunchToStorage() {
  return editLunchItem(async () => {
    fireEvent.change(
      await screen.findByRole("textbox", { name: "搜索小分类" }),
      { target: { value: "收纳" } },
    );
    fireEvent.click(await screen.findByRole("button", { name: "收纳" }));
  });
}
function markLunchPendingReimbursement() {
  return editLunchItem(() => {
    fireEvent.click(screen.getByRole("checkbox", { name: "待报销" }));
  });
}
async function openLunchAmount() {
  click("修改明细 1 金额：待输入");
  await screen.findByLabelText("金额计算器");
}
async function confirmLunchAmount() {
  await openLunchAmount();
  pressItemAmountKey("8");
  pressItemAmountKey("确定");
  await waitKeypadClosed();
}
async function changeReceiptNote() {
  click("修改备注：添加备注");
  fireEvent.change(screen.getByRole("textbox", { name: "备注" }), {
    target: { value: "一起吃午餐" },
  });
  click("完成");
  await waitFor(() =>
    expect(screen.queryByRole("textbox", { name: "备注" })).toBeNull(),
  );
}
async function changeReceiptTime() {
  const hourLabel = `选择 ${(new Date().getHours() + 1) % 24} 时`;
  fireEvent.click(screen.getByRole("button", { name: /^修改时间：/ }));
  fireEvent.click(screen.getByRole("button", { name: /时刻/ }));
  fireEvent.click(screen.getByLabelText(hourLabel));
  fireEvent.click(screen.getByText("完成", { selector: "button" }));
  await waitFor(() => expect(screen.queryByLabelText(hourLabel)).toBeNull());
}
async function chooseCashPayment(firstPayment = false) {
  if (firstPayment) {
    await addEntryPaymentAccount("现金 JPY");
  } else {
    click("更换支付账户 1");
    await screen.findByRole("radio", { name: "现金 JPY" });
    selectAccount("现金 JPY");
  }
  await waitFor(() =>
    expect(receiptLine("更换支付账户 1")).toHaveTextContent("现金"),
  );
}
function waitKeypadClosed() {
  return waitFor(() =>
    expect(screen.queryByLabelText("金额计算器")).not.toBeInTheDocument(),
  );
}
afterEach(() => {
  vi.useRealTimers();
});

describe("TransactionStepFlow", () => {
  it("打开直接显示空小票、关闭和切换方式，没有进度条", () => {
    setup();
    expect(heading("从商家记账")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "修改商家：请选择商家" }),
    ).toBeVisible();
    expect(merchantDrawerOpen()).toBe(false);
    expect(
      screen.getByRole("button", { name: "关闭记账" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "切换方式" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: /进度/ })).toBeNull();
    expect(
      screen.queryByRole("button", { name: /下一步|去确认|回到确认/ }),
    ).toBeNull();
  });

  it.each(["头像", "文字"])("点击空商家%s打开抽屉", (part) => {
    setup();
    const button = screen.getByRole("button", { name: "修改商家：请选择商家" });
    fireEvent.click(
      part === "头像"
        ? within(button).getByTestId("StorefrontOutlinedIcon")
        : within(button).getByText("请选择商家"),
    );
    expect(merchantDrawerOpen()).toBe(true);
  });

  it("自动带出后仍显示关闭和切换方式", async () => {
    quickSetup();
    await selectEntryMerchant("7-Eleven");
    expect(heading("从商家记账")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /返回/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: "关闭记账" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "切换方式" })).toBeVisible();
  });

  it("StrictMode 重挂载的空小票不压哨兵，卸载不产生历史遍历", async () => {
    const view = renderEntryComponent(
      <StrictMode>
        <TransactionStepFlow {...flowFixture} />
      </StrictMode>,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(window.history.pushState).not.toHaveBeenCalled();
    view.unmount();
    await act(async () => {
      await Promise.resolve();
    });
    expect(window.history.go).not.toHaveBeenCalled();
  });
  it("快速路线仍在等待建议时关闭不弹无法保存的确认", async () => {
    const { props } = quickSetup({ suggestionsMerchantId: "life" });
    await selectEntryMerchant("7-Eleven");
    expectSuggestionsLoadingRows(true);
    expect(saveButton()).toBeVisible();
    click("关闭记账");
    await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
  });

  it.each<[string, string, (() => Promise<void>)?]>([
    ["只清空自动账户", "删除支付账户 1"],
    ["只删除自动明细", "删除明细 1"],
    [
      "清空自动账户后选其他账户",
      "删除支付账户 1",
      () => chooseCashPayment(true),
    ],
    [
      "清空自动账户后选回同一账户",
      "删除支付账户 1",
      () => addEntryPaymentAccount(),
    ],
    ["删除自动明细后新增明细", "删除明细 1", addLunchItem],
  ])("%s时按手动修改情况提示未保存", async (_, deleteButton, edit) => {
    const { props } = quickSetup();
    await selectEntryMerchant("7-Eleven");
    fireEvent.click(await screen.findByRole("button", { name: deleteButton }));
    await edit?.();
    click("关闭记账");
    if (edit) {
      expect(
        await screen.findByRole("dialog", { name: "尚未保存" }),
      ).toBeVisible();
      expect(props.onClose).not.toHaveBeenCalled();
    } else {
      await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
      expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
    }
  });

  it("添加付款账户再删除，内容虽回到原样，关闭时仍要确认", async () => {
    const { props } = quickSetup();
    await selectEntryMerchant("7-Eleven");
    await screen.findByRole("button", { name: "保存记账" });
    click("添加付款账户");
    selectAccount("现金 JPY");
    await screen.findByRole("button", { name: "删除支付账户 2" });
    click("删除支付账户 2");
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "删除支付账户 2" }),
      ).toBeNull(),
    );
    click("关闭记账");
    expect(
      await screen.findByRole("dialog", { name: "尚未保存" }),
    ).toBeInTheDocument();
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("搜索商家后关闭抽屉，再关闭小票无需确认", async () => {
    const { props } = quickSetup();
    click("修改商家：请选择商家");
    fireEvent.change(screen.getByRole("textbox", { name: "搜索商家" }), {
      target: { value: "关键词" },
    });
    click("关闭选择商家编辑");
    await waitMerchantDrawerClosed();
    click("关闭记账");
    await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
    expect(screen.queryByText("尚未保存")).toBeNull();
  });
  it("小票修改后关闭：继续编辑保留内容，放弃只关闭本流程", async () => {
    const { props } = quickSetup();
    await selectEntryMerchant("7-Eleven");
    click("修改备注：添加备注");
    fireEvent.change(screen.getByRole("textbox", { name: "备注" }), {
      target: { value: "手动备注" },
    });
    click("完成");
    fireEvent.click(await screen.findByRole("button", { name: "关闭记账" }));
    expect(
      screen.getByRole("dialog", { name: "尚未保存" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "保存并退出" }),
    ).toBeInTheDocument();
    click("继续编辑");
    expect(props.onClose).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull(),
    );
    click("关闭记账");
    click("放弃修改");
    await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
  });

  it.each<[string, TransactionStepFlowProps["suggestions"]]>([
    ["有历史的商家", quickSuggestions],
    ["没有历史的商家", emptySuggestions],
  ])("只选%s时退出不弹确认，自动填写不算修改", async (_, suggestions) => {
    const { props } = quickSetup({ suggestions });
    await selectEntryMerchant("7-Eleven");
    await screen.findByRole("button", { name: "保存记账" });
    expect(screen.queryAllByRole("alert")).toHaveLength(0);
    click("关闭记账");
    await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
  });

  it.each<[string, () => Promise<void>]>([
    [
      "付款账户",
      async () => {
        click("添加付款账户");
        selectAccount("现金 JPY");
        await waitFor(() =>
          expect(receiptLine("更换支付账户 1")).toHaveTextContent("现金"),
        );
      },
    ],
    [
      "备注",
      async () => {
        click("修改备注：添加备注");
        fireEvent.change(screen.getByRole("textbox", { name: "备注" }), {
          target: { value: "手动修改" },
        });
        click("完成");
        await waitFor(() =>
          expect(screen.queryByRole("textbox", { name: "备注" })).toBeNull(),
        );
      },
    ],
    [
      "明细",
      async () => {
        await addLunchItem();
      },
    ],
    ["时间", changeReceiptTime],
  ])("手动修改%s后关闭才弹未保存确认", async (_, change) => {
    quickSetup({ suggestions: emptySuggestions });
    await selectEntryMerchant("7-Eleven");
    await screen.findByRole("button", { name: "保存记账" });
    await change();
    click("关闭记账");
    expect(
      await screen.findByRole("dialog", { name: "尚未保存" }),
    ).toBeInTheDocument();
  });

  it("退出确认保存校验失败时留在小票，修复后正常保存且无残留离开意图", async () => {
    const action = vi.fn(async () => ({}));
    const { props } = quickSetup({ suggestions: emptySuggestions, action });
    await selectEntryMerchant("7-Eleven");
    click("修改备注：添加备注");
    fireEvent.change(screen.getByRole("textbox", { name: "备注" }), {
      target: { value: "购买日用品" },
    });
    click("完成");
    fireEvent.click(await screen.findByRole("button", { name: "关闭记账" }));
    click("保存并退出");
    expect(
      await screen.findByRole("button", { name: "请添加付款账户" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "请添加明细" }),
    ).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
    click("请添加付款账户");
    selectAccount("现金 JPY");
    await waitFor(() =>
      expect(receiptLine("更换支付账户 1")).toHaveTextContent("现金"),
    );
    await addLunchItem();
    // 已解决的提示消失；新出现的问题等下一次保存才提示。
    expect(screen.queryAllByRole("alert")).toHaveLength(0);
    expect(screen.queryByText(/还有 1 条明细没填金额/)).toBeNull();
    click("保存记账");
    expect(
      await screen.findByText(/还有 1 条明细没填金额/),
    ).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
    click("修改明细 1 金额：待输入");
    pressItemAmountKey("8");
    pressItemAmountKey("确定");
    await waitKeypadClosed();
    expect(screen.queryAllByRole("alert")).toHaveLength(0);
    click("保存记账");
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("从商家记账保存并关闭时，小票上的成功提示不会闪现", async () => {
    const action = vi.fn(async () => ({ success: "记账成功" }));
    const { props, rerender } = quickSetup({
      ...receiptFlowFixture,
      action,
      suggestions: emptySuggestions,
    });
    await selectEntryMerchant("7-Eleven");
    await screen.findByRole("button", { name: "保存记账" });
    click("删除明细 2");

    click("关闭记账");
    click("保存并退出");
    await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
    await waitFor(() => expect(saveButton()).toBeEnabled());
    expect(screen.queryByText("记账成功", { exact: true })).toBeNull();
    expect(screen.queryByText("保存成功", { exact: true })).toBeNull();

    rerender(<TransactionStepFlow {...props} open={false} />);
    expect(await screen.findByRole("status")).toHaveTextContent("保存成功");
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("关闭后重新打开不保留上次内容", async () => {
    const view = quickSetup();
    await selectEntryMerchant("7-Eleven");
    expect(merchantDrawerOpen()).toBe(false);
    view.rerender(<TransactionStepFlow {...view.props} open={false} />);
    view.rerender(<TransactionStepFlow {...view.props} />);
    expect(
      screen.getByRole("button", { name: "修改商家：请选择商家" }),
    ).toBeVisible();
  });

  it("通过外框打开方式抽屉，清理历史后通知外部切换方式", async () => {
    const { props } = setup();
    click("切换方式");
    click("账户周转");
    await waitFor(() =>
      expect(props.onMethodChange).toHaveBeenCalledWith("transfer"),
    );
  });
});

describe("TransactionStepFlow 换商家", () => {
  it("预填明细且尚未选商家时，首次选择不走换商家读取状态", async () => {
    quickSetup({
      suggestionsMerchantId: "life",
      itemsOptions: {
        ...receiptItemsOptions,
        initialItems: filledItems,
        initialPayments: [{ accountId: "paypay", amount: null }],
      },
    });
    await selectEntryMerchant("7-Eleven");
    expectSuggestionsLoadingRows(false);
    expect(screen.getByRole("button", { name: "添加明细" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "添加付款账户" })).toBeEnabled();
  });

  it.each([false, true])(
    "换商家立即清空并读取，建议已到达为 %s 时关闭无需确认",
    async (receiveSuggestions) => {
      const { props, rerender } = quickSetup();
      await selectEntryMerchant("7-Eleven");
      expect(screen.getByText("午餐")).toBeInTheDocument();
      expect(receiptLine("更换支付账户 1")).toHaveTextContent("PayPay");
      expectAutomaticNotice();

      await selectEntryMerchant("LIFE超市", "7-Eleven");
      expectSuggestionsLoadingRows(true);
      expect(screen.queryByText("午餐")).toBeNull();
      expect(screen.queryByText("咖啡")).toBeNull();
      expect(
        screen.queryByRole("button", { name: "更换支付账户 1" }),
      ).toBeNull();
      expectAutomaticNotice(false);

      if (receiveSuggestions) {
        rerender(
          <TransactionStepFlow
            {...props}
            suggestionsMerchantId="life"
            suggestions={lifeSuggestions}
          />,
        );
        expectSuggestionsLoadingRows(false);
        expect(screen.getByText("收纳")).toBeInTheDocument();
        expect(receiptLine("更换支付账户 1")).toHaveTextContent("现金");
        expectAutomaticNotice();
      }

      click("关闭记账");
      await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
      expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
    },
  );

  it("换商家无建议时小票保持空白并恢复两个添加按钮", async () => {
    const { props, rerender } = quickSetup();
    await selectEntryMerchant("7-Eleven");

    await selectEntryMerchant("LIFE超市", "7-Eleven");
    expectSuggestionsLoadingRows(true);
    rerender(
      <TransactionStepFlow
        {...props}
        suggestionsMerchantId="life"
        suggestions={emptySuggestions}
      />,
    );
    expectSuggestionsLoadingRows(false);
    expect(screen.getByRole("button", { name: "添加明细" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "添加付款账户" })).toBeEnabled();
  });

  it("换商家获取建议超时，恢复两个添加按钮且晚到建议仍可补上", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { props, rerender } = quickSetup();
    await selectEntryMerchant("7-Eleven");
    await selectEntryMerchant("LIFE超市", "7-Eleven");
    expect(screen.getByText("正在按习惯准备明细…")).toBeInTheDocument();

    waitQuickRouteTimeout();
    expectSuggestionsLoadingRows(false);
    expect(screen.getByRole("button", { name: "添加明细" })).toBeEnabled();
    expectNoPaymentRow();
    expect(screen.queryByText("午餐")).toBeNull();
    rerender(
      <TransactionStepFlow
        {...props}
        suggestionsMerchantId="life"
        suggestions={{ ...quickSuggestions, automaticCategoryIds: ["storage"] }}
      />,
    );
    expect(screen.getByText("收纳")).toBeInTheDocument();
    expect(screen.queryByText("午餐")).toBeNull();
  });

  it("换商家读取中修改备注，立即停止读取且晚到建议不覆盖明细", async () => {
    const { props, rerender } = quickSetup();
    await selectEntryMerchant("7-Eleven");
    await selectEntryMerchant("LIFE超市", "7-Eleven");
    expect(screen.getByText("正在按习惯准备明细…")).toBeInTheDocument();

    await changeReceiptNote();
    expectSuggestionsLoadingRows(false);
    expect(
      screen.getByRole("button", { name: "添加明细" }),
    ).toBeInTheDocument();
    expectNoPaymentRow();
    expect(screen.queryByText("午餐")).toBeNull();
    rerender(
      <TransactionStepFlow
        {...props}
        suggestionsMerchantId="life"
        suggestions={{ ...quickSuggestions, automaticCategoryIds: ["storage"] }}
      />,
    );
    expect(screen.queryByText("午餐")).toBeNull();
    expect(screen.queryByText("咖啡")).toBeNull();
    expect(screen.queryByText("收纳")).toBeNull();
    expect(screen.getByText("一起吃午餐")).toBeInTheDocument();
  });

  it("等待中重选同一商家，建议到达后仍自动带出", async () => {
    const { props, rerender } = quickSetup({ suggestionsMerchantId: "coffee" });
    await selectEntryMerchant("7-Eleven");
    expectSuggestionsLoadingRows(true);
    await selectEntryMerchant("7-Eleven", "7-Eleven");
    expectSuggestionsLoadingRows(true);
    rerender(<TransactionStepFlow {...props} suggestionsMerchantId="seven" />);
    expect(await screen.findByText("午餐")).toBeInTheDocument();
    expect(receiptLine("更换支付账户 1")).toHaveTextContent("PayPay");
    expectSuggestionsLoadingRows(false);
  });

  it("再次选择同一个商家不进入读取状态", async () => {
    quickSetup();
    await selectEntryMerchant("7-Eleven");
    await selectEntryMerchant("7-Eleven", "7-Eleven");
    expectSuggestionsLoadingRows(false);
    expect(screen.getByText("午餐")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "添加明细" })).toBeEnabled();
  });

  it("自动明细已带出后连续换商家会重新计时", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { props, rerender } = quickSetup();
    await selectEntryMerchant("7-Eleven");
    await selectEntryMerchant("LIFE超市", "7-Eleven");
    waitQuickRouteTimeout(quickRouteSuggestionTimeoutMs - 500);
    await selectEntryMerchant("星巴克", "LIFE超市");
    waitQuickRouteTimeout(1000);
    expect(screen.getByText("正在按习惯准备明细…")).toBeInTheDocument();

    rerender(
      <TransactionStepFlow
        {...props}
        suggestionsMerchantId="coffee"
        suggestions={{ ...quickSuggestions, automaticCategoryIds: ["storage"] }}
      />,
    );
    expectSuggestionsLoadingRows(false);
    expect(screen.getByText("收纳")).toBeInTheDocument();
    expect(screen.queryByText("午餐")).toBeNull();
    expect(screen.queryByText("咖啡")).toBeNull();
  });

  it("换商家立即关闭抽屉，读取超时后仍留在同一个小票", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const view = quickSetup({ suggestions: emptySuggestions });
    await selectEntryMerchant("7-Eleven");
    const form = saveButton().closest("form");
    click("修改商家：7-Eleven");
    fireEvent.click(screen.getAllByRole("button", { name: "LIFE超市" })[0]);
    await waitMerchantDrawerClosed();
    expect(
      screen.getByRole("button", { name: "修改商家：LIFE超市" }),
    ).toBeInTheDocument();
    expectSuggestionsLoadingRows(true);
    expect(merchantDrawerOpen()).toBe(false);
    expect(saveButton().closest("form")).toBe(form);
    waitQuickRouteTimeout();
    expect(saveButton().closest("form")).toBe(form);
    expect(heading("从商家记账")).toBeInTheDocument();
    view.rerender(
      <TransactionStepFlow
        {...view.props}
        suggestionsMerchantId="life"
        suggestions={quickSuggestions}
      />,
    );
    expect(receiptLine("更换支付账户 1")).toHaveTextContent("PayPay");
  });

  it.each([
    {
      field: "金额",
      edit: confirmLunchAmount,
      amount: "¥8",
      account: "PayPay",
      note: "添加备注",
    },
    {
      field: "付款账户",
      edit: chooseCashPayment,
      amount: "待输入",
      account: "现金",
      note: "添加备注",
    },
    {
      field: "备注",
      edit: changeReceiptNote,
      amount: "待输入",
      account: "PayPay",
      note: "一起吃午餐",
    },
  ])(
    "修改$field后换商家只更新商家，晚到的建议不应用",
    async ({ edit, amount, account, note }) => {
      const { props, rerender } = quickSetup();
      await selectEntryMerchant("7-Eleven");
      await edit();
      await selectEntryMerchant("LIFE超市", "7-Eleven");
      expectSuggestionsLoadingRows(false);

      rerender(
        <TransactionStepFlow
          {...props}
          suggestionsMerchantId="life"
          suggestions={{
            ...lifeSuggestions,
            recommendedAccountIds: ["cny"],
          }}
        />,
      );
      expectSuggestionsLoadingRows(false);
      expect(screen.getByText("午餐")).toBeInTheDocument();
      expect(screen.getByText("咖啡")).toBeInTheDocument();
      expect(screen.queryByText("收纳")).toBeNull();
      expect(
        screen.getByRole("button", { name: `修改明细 1 金额：${amount}` }),
      ).toBeInTheDocument();
      expect(receiptLine("更换支付账户 1")).toHaveTextContent(account);
      expect(
        screen.getByRole("button", { name: `修改备注：${note}` }),
      ).toBeInTheDocument();
      expectAutomaticNotice(false);
    },
  );

  it("只删除自动明细后换商家，仍保留剩余内容并跳过新商家建议", async () => {
    const { props, rerender } = quickSetup();
    await selectEntryMerchant("7-Eleven");
    click("删除明细 1");
    await selectEntryMerchant("LIFE超市", "7-Eleven");
    rerender(
      <TransactionStepFlow
        {...props}
        suggestionsMerchantId="life"
        suggestions={lifeSuggestions}
      />,
    );
    expectSuggestionsLoadingRows(false);
    expect(screen.getByText("咖啡")).toBeInTheDocument();
    expect(screen.queryByText("收纳")).toBeNull();
    expect(receiptLine("更换支付账户 1")).toHaveTextContent("PayPay");
    click("关闭记账");
    await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
  });

  it("重新选同一个商家时明细不变", async () => {
    const { props, rerender } = quickSetup();
    await selectEntryMerchant("7-Eleven");
    expect(await screen.findByText("从商家记账")).toBeInTheDocument();
    click("删除明细 1");
    click("修改商家：7-Eleven");
    await selectEntryMerchant("7-Eleven");
    await waitMerchantDrawerClosed();
    rerender(
      <TransactionStepFlow {...props} suggestions={{ ...quickSuggestions }} />,
    );
    expect(screen.queryByText("午餐")).toBeNull();
    expectAutomaticNotice(false);
  });
});

describe("TransactionStepFlow 进入小票", () => {
  it("快速路线有自动明细：选好推荐账户、自动明细待输入，不弹出金额键盘", async () => {
    const { props } = quickSetup();
    await selectEntryMerchant("7-Eleven");
    expect(await screen.findByText("从商家记账")).toBeInTheDocument();
    expect(props.onAccountSelect).toHaveBeenCalledWith(flowFixture.accounts[1]);
    expectAutomaticNotice();
    expect(
      screen.getByRole("button", { name: "修改明细 1 金额：待输入" }),
    ).toBeInTheDocument();
    expect(receiptLine("更换支付账户 1")).toHaveTextContent("PayPay");
    expect(screen.queryByLabelText("金额计算器")).not.toBeInTheDocument();
    expect(
      screen.queryByText("还有 2 条明细没填金额，点一下去填写"),
    ).toBeNull();
    expect(saveButton()).toBeEnabled();
    click("保存记账");
    expect(
      screen.getByText("还有 2 条明细没填金额，点一下去填写"),
    ).toBeInTheDocument();
  });

  it("快速路线只自动选好推荐账户时也显示提示", async () => {
    quickSetup({
      suggestions: { ...quickSuggestions, automaticCategoryIds: [] },
    });
    await selectEntryMerchant("7-Eleven");
    expect(await screen.findByText("从商家记账")).toBeInTheDocument();
    expect(receiptLine("更换支付账户 1")).toHaveTextContent("PayPay");
    expectAutomaticNotice();
    expect(
      screen.getByRole("button", { name: "添加明细" }),
    ).toBeInTheDocument();
  });

  it("没有历史：首次不提示，保存时提示缺项，补齐后可以保存", async () => {
    quickSetup({ suggestions: emptySuggestions });
    await selectEntryMerchant("7-Eleven");
    await screen.findByRole("button", { name: "添加明细" });
    expectSuggestionsLoadingRows(false);
    expectAutomaticNotice(false);
    expectNoPaymentRow();
    expect(screen.queryByRole("button", { name: "请添加付款账户" })).toBeNull();
    expect(saveButton()).toBeEnabled();
    click("保存记账");
    expectNoPaymentRow();
    expect(
      screen.getByRole("button", { name: "请添加付款账户" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "请添加明细" }),
    ).toBeInTheDocument();
    click("添加付款账户");
    selectAccount("现金 JPY");
    await waitFor(() =>
      expect(receiptLine("更换支付账户 1")).toHaveTextContent("现金"),
    );
    click("添加明细");
    expect(
      screen.getByRole("button", { name: "午餐", pressed: true }),
    ).toBeInTheDocument();
    click("确定");
    expect(await screen.findByLabelText("金额计算器")).toBeInTheDocument();
    pressItemAmountKey("8");
    pressItemAmountKey("确定");
    await waitFor(() => expect(saveButton()).toBeEnabled());
  });

  it("没有有效记录的商家直接显示空小票，换到有记录的商家仍会读取", async () => {
    const { props } = quickSetup({ suggestionsMerchantId: "life" });
    await selectEntryMerchant("新开商家");
    expectSuggestionsLoadingRows(false);
    expectNoPaymentRow();
    expect(screen.getByRole("button", { name: "添加明细" })).toBeVisible();
    expect(props.onMerchantSelect).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: "new", hasTransactions: false }),
    );

    await selectEntryMerchant("7-Eleven", "新开商家");
    expectSuggestionsLoadingRows(true);
    expect(props.onMerchantSelect).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ id: "seven", hasTransactions: true }),
    );
  });

  it("已自动带出的明细换成无记录商家时立即清空且不再读取", async () => {
    const { props } = quickSetup();
    await selectEntryMerchant("7-Eleven");
    expectAutomaticNotice();
    await selectEntryMerchant("新开商家", "7-Eleven");
    expectSuggestionsLoadingRows(false);
    expectAutomaticNotice(false);
    expectNoPaymentRow();
    expect(screen.queryByRole("button", { name: "编辑明细 1" })).toBeNull();
    expect(props.onMerchantSelect).toHaveBeenCalledTimes(2);
  });

  it("选商家后头像不加载，两处显示读取建议，建议到达后只应用一次", async () => {
    const { props, rerender } = quickSetup({ suggestionsMerchantId: "life" });
    await selectEntryMerchant("7-Eleven");
    expectSuggestionsLoadingRows(true);
    expect(
      screen.getByRole("button", { name: "修改商家：7-Eleven" }),
    ).toBeVisible();
    const loaded = { ...props, suggestionsMerchantId: "seven" };
    rerender(<TransactionStepFlow {...loaded} />);
    expect(await screen.findByText("从商家记账")).toBeInTheDocument();
    expectSuggestionsLoadingRows(false);
    expect(receiptLine("更换支付账户 1")).toHaveTextContent("PayPay");
    expect(
      screen.getByRole("button", { name: "修改明细 1 金额：待输入" }),
    ).toBeInTheDocument();
    click("删除明细 1");
    rerender(
      <TransactionStepFlow {...loaded} suggestions={{ ...quickSuggestions }} />,
    );
    expectAutomaticNotice(false);
  });

  it("超过等待时间读取行换回按钮；没动过小票时只补上当前商家晚到的建议一次", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { props, rerender } = quickSetup({ suggestionsMerchantId: "life" });
    await selectEntryMerchant("7-Eleven");
    waitQuickRouteTimeout(1000);
    expectSuggestionsLoadingRows(true);
    waitQuickRouteTimeout(1000);
    expectSuggestionsLoadingRows(false);
    for (const name of ["添加明细", "添加付款账户"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toBeInTheDocument();
    }
    expect(heading("从商家记账")).toBeInTheDocument();
    expectNoPaymentRow();
    // 其他商家的建议不应用。
    rerender(<TransactionStepFlow {...props} suggestionsMerchantId="coffee" />);
    expectAutomaticNotice(false);
    rerender(<TransactionStepFlow {...props} suggestionsMerchantId="seven" />);
    expect(receiptLine("更换支付账户 1")).toHaveTextContent("PayPay");
    expectAutomaticNotice();
    click("删除明细 1");
    rerender(
      <TransactionStepFlow
        {...props}
        suggestionsMerchantId="seven"
        suggestions={{ ...quickSuggestions }}
      />,
    );
    expectAutomaticNotice(false);
  });

  it.each<[string, () => Promise<void>]>([
    ["选了账户", () => chooseCashPayment(true)],
    ["加了明细", addLunchItem],
    [
      "加了又删了明细",
      async () => {
        await addLunchItem();
        click("删除明细 1");
      },
    ],
  ])("超时后%s，晚到的建议不再应用", async (_, touch) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { props, rerender } = quickSetup({ suggestionsMerchantId: "life" });
    await selectEntryMerchant("7-Eleven");
    waitQuickRouteTimeout();
    await touch();
    const form = saveButton().closest("form")!;
    const accountId = new FormData(form).get("accountId");
    rerender(<TransactionStepFlow {...props} suggestionsMerchantId="seven" />);
    expect(new FormData(form).get("accountId")).toBe(accountId);
    if (!accountId) expectNoPaymentRow();
    expectAutomaticNotice(false);
    expect(screen.queryByText("咖啡")).toBeNull();
  });

  it("等待建议期间修改备注立即结束读取，之后晚到的建议不覆盖小票", async () => {
    const { props, rerender } = quickSetup({ suggestionsMerchantId: "life" });
    await selectEntryMerchant("7-Eleven");
    expectSuggestionsLoadingRows(true);
    await changeReceiptNote();
    expectSuggestionsLoadingRows(false);
    expect(
      screen.getByRole("button", { name: "添加明细" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "添加付款账户" }),
    ).toBeInTheDocument();
    rerender(<TransactionStepFlow {...props} suggestionsMerchantId="seven" />);
    expectNoPaymentRow();
    expectAutomaticNotice(false);
    expect(screen.queryByText("午餐")).toBeNull();
    expect(screen.getByText("一起吃午餐")).toBeInTheDocument();
  });

  it("等建议中即使没有返回建议，超时后也恢复可操作的两处按钮", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    quickSetup({ suggestions: undefined, suggestionsMerchantId: "life" });
    await selectEntryMerchant("7-Eleven");
    expectSuggestionsLoadingRows(true);
    waitQuickRouteTimeout();
    expectSuggestionsLoadingRows(false);
    expect(screen.getByRole("button", { name: "添加明细" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "添加付款账户" })).toBeEnabled();
  });

  it("加载中点另一个商家时改为加载新商家，只应用新商家的建议", async () => {
    const { props, rerender } = quickSetup({ suggestionsMerchantId: "coffee" });
    await selectEntryMerchant("7-Eleven");
    await selectEntryMerchant("LIFE超市", "7-Eleven");
    expect(props.onMerchantSelect).toHaveBeenLastCalledWith(
      flowFixture.merchants[0],
    );
    expectSuggestionsLoadingRows(true);
    expect(
      screen.getByRole("button", { name: "修改商家：LIFE超市" }),
    ).toBeVisible();
    rerender(<TransactionStepFlow {...props} suggestionsMerchantId="life" />);
    expect(
      await screen.findByRole("button", { name: "修改商家：LIFE超市" }),
    ).toBeInTheDocument();
  });

  it("加载中改点另一个商家时重新开始等待计时", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { props, rerender } = quickSetup({ suggestionsMerchantId: "coffee" });
    await selectEntryMerchant("7-Eleven");
    waitQuickRouteTimeout(quickRouteSuggestionTimeoutMs - 500);
    await selectEntryMerchant("LIFE超市", "7-Eleven");
    waitQuickRouteTimeout(1000);
    expectSuggestionsLoadingRows(true);
    rerender(<TransactionStepFlow {...props} suggestionsMerchantId="life" />);
    expectSuggestionsLoadingRows(false);
    expect(heading("从商家记账")).toBeInTheDocument();
    expect(receiptLine("更换支付账户 1")).toHaveTextContent("PayPay");
    expectAutomaticNotice();
  });
});

describe("TransactionStepFlow 自动添加提示", () => {
  async function enterWithAutomaticNotice(
    overrides: Partial<TransactionStepFlowProps> = {},
  ) {
    quickSetup(overrides);
    await selectEntryMerchant("7-Eleven");
    await screen.findByRole("button", { name: "保存记账" });
    expectAutomaticNotice();
  }

  // 对这笔账单做任意修改都收起提示（#1028）。
  it.each([
    ["确认修改金额", confirmLunchAmount],
    ["修改分类", changeLunchToStorage],
    ["新增明细", addLunchItem],
    ["删除自动明细", () => click("删除明细 1")],
    ["更换付款账户", chooseCashPayment],
    ["修改备注", changeReceiptNote],
    ["修改时间", changeReceiptTime],
    ["设为待报销", markLunchPendingReimbursement],
  ])("%s后隐藏提示", async (_, edit) => {
    await enterWithAutomaticNotice();
    await edit();
    expectAutomaticNotice(false);
  });

  it("没有推荐账户时，第一次选择付款账户也隐藏提示", async () => {
    await enterWithAutomaticNotice({
      suggestions: { ...quickSuggestions, recommendedAccountIds: [] },
    });
    await chooseCashPayment(true);
    expectAutomaticNotice(false);
  });

  it("取消金额输入后保留提示", async () => {
    await enterWithAutomaticNotice();
    await openLunchAmount();
    pressItemAmountKey("8");
    closeAmountDrawer();
    await waitKeypadClosed();
    expectAutomaticNotice();
  });
});

describe("TransactionStepFlow 编辑明细", () => {
  it.each([
    ["已有金额时不打开金额键盘", "800", false],
    ["金额为空时打开金额键盘", "", true],
  ])("保存修改后，%s", async (_, amount, opens) => {
    quickSetup({
      suggestions: emptySuggestions,
      itemsOptions: {
        ...receiptItemsOptions,
        initialItems: [{ categoryId: "lunch", amount }],
      },
    });
    await selectEntryMerchant("7-Eleven");
    click("编辑明细 1");
    await screen.findByRole("button", { name: "保存修改" });
    click("保存修改");
    if (opens)
      expect(await screen.findByLabelText("金额计算器")).toBeInTheDocument();
    else
      await waitFor(() =>
        expect(screen.queryByRole("button", { name: "保存修改" })).toBeNull(),
      );
    expect(!!screen.queryByLabelText("金额计算器")).toBe(opens);
  });
});

describe("TransactionStepFlow 自动特殊收入 #1102", () => {
  const kinds = ["refund", "reimbursement"] as const;
  const categories: ItemsStepOptions["categoryOptions"] = [
    ...receiptItemsOptions.categoryOptions,
    {
      id: "refund-system",
      name: "退款",
      parentId: "special-income",
      parentName: "特殊收入",
      systemKey: "refund",
      type: "income",
    },
    {
      id: "reimbursement-system",
      name: "报销",
      parentId: "special-income",
      parentName: "特殊收入",
      systemKey: "reimbursement",
      type: "income",
    },
  ];
  function automaticSpecialSetup(kind: (typeof kinds)[number]) {
    // 候选固定在历史月份，测试时钟跟随夹具，避免跨月后读不到候选。
    vi.setSystemTime(new Date(selectedCandidate.transactionAt));
    return quickSetup({
      itemsOptions: {
        ...receiptItemsOptions,
        categoryOptions: categories,
        loadRefundPageAction: loadCandidatePage,
        loadReimbursementPageAction: loadReimbursementPage,
      },
      suggestions: {
        ...quickSuggestions,
        automaticCategoryIds: [`${kind}-system`],
        quickAmounts: [
          {
            categoryId: `${kind}-system`,
            currency: "JPY",
            lastAmount: "999",
            frequentAmounts: ["500"],
          },
        ],
      },
      action: vi.fn(async () => ({})),
    });
  }
  function selectOriginalLabel(kind: (typeof kinds)[number], index = 1) {
    return `第${index}条${kind === "refund" ? "退款" : "报销"}明细：选择原支出`;
  }
  function clickSelectOriginal(kind: (typeof kinds)[number]) {
    click(selectOriginalLabel(kind));
  }
  function assertUnlinked(kind: (typeof kinds)[number]) {
    const form = saveButton().closest("form")!;
    expect(new FormData(form).get("itemAmount")).toBe("");
    expect(new FormData(form).get("itemRefundedItemId")).toBe("");
    expect(new FormData(form).get("itemReimbursementItemId")).toBe("");
    expect(
      screen.getByRole("button", { name: selectOriginalLabel(kind) }),
    ).toBeVisible();
    expect(receiptLine("编辑明细 1")).toHaveTextContent(
      kind === "refund" ? "退款收入" : "报销收入",
    );
    expect(receiptLine("编辑明细 1")).toHaveTextContent("还没选原支出");
    return form;
  }
  async function chooseOriginal(kind: (typeof kinds)[number]) {
    await screen.findByRole("button", {
      name: `选择${kind === "refund" ? "退款" : "报销"}明细 USB-C 充电器`,
    });
    click(`选择${kind === "refund" ? "退款" : "报销"}明细 USB-C 充电器`);
  }

  it.each(kinds)("自动带出 %s 显示待选择原支出", async (kind) => {
    automaticSpecialSetup(kind);
    await selectEntryMerchant("7-Eleven");
    assertUnlinked(kind);
    expectAutomaticNotice();
    expect(screen.queryByLabelText("金额计算器")).toBeNull();
    clickSelectOriginal(kind);
    expect(
      screen.getByRole("button", {
        name: `明细类型${kind === "refund" ? "退款" : "报销"}`,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "确定" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "取消" })).toBeVisible();
  });

  it.each(kinds)("%s 保存拦截与关联确认", async (kind) => {
    const { props } = automaticSpecialSetup(kind);
    await selectEntryMerchant("7-Eleven");
    const form = assertUnlinked(kind);
    const pendingText = within(receiptLine("编辑明细 1")).getByText(
      "还没选原支出",
    );
    const pendingColor = getComputedStyle(pendingText).color;
    click("保存记账");
    expect(props.action).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", {
        name: `请为${kind === "refund" ? "退款" : "报销"}明细选择原支出`,
      }),
    ).toBeInTheDocument();
    expect(receiptLine("编辑明细 1")).toHaveAttribute("data-invalid", "true");
    expect(getComputedStyle(pendingText).color).not.toBe(pendingColor);
    const before = [...new FormData(form).entries()];
    clickSelectOriginal(kind);
    await chooseOriginal(kind);
    // MUI 抽屉打开期间小票被 aria-hidden，直接检查隐藏字段而不查询背景按钮。
    expect([...new FormData(form).entries()]).toEqual(before);
    click("确定");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "取消" })).toBeNull(),
    );
    expect(new FormData(form).get("itemAmount")).toBe("3280");
    expect(
      new FormData(form).get(
        kind === "refund" ? "itemRefundedItemId" : "itemReimbursementItemId",
      ),
    ).toBe(selectedCandidate.id);
    expect(screen.queryByText("还没选原支出")).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: `请为${kind === "refund" ? "退款" : "报销"}明细选择原支出`,
      }),
    ).toBeNull();
    expect(receiptLine("编辑明细 1")).not.toHaveAttribute("data-invalid");
    expect(receiptLine("编辑明细 1")).toHaveTextContent("抵消原支出 ¥3,280");
    expectAutomaticNotice(false);
    click("关闭记账");
    expect(
      await screen.findByRole("dialog", { name: "尚未保存" }),
    ).toBeVisible();
  });

  it.each(kinds)("%s 删除待关联明细后关闭不提醒", async (kind) => {
    const { props } = automaticSpecialSetup(kind);
    await selectEntryMerchant("7-Eleven");
    assertUnlinked(kind);
    click("保存记账");
    const errorName = `请为${kind === "refund" ? "退款" : "报销"}明细选择原支出`;
    expect(screen.getByRole("button", { name: errorName })).toBeVisible();
    click("删除明细 1");
    expect(screen.queryByRole("button", { name: errorName })).toBeNull();
    expect(screen.queryByText("还没选原支出")).toBeNull();
    click("关闭记账");
    await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
  });

  it.each([
    ["取消", "取消"],
    ["右上关闭", "关闭"],
    ["点抽屉外部", "backdrop"],
  ] as const)("选候选后%s不改小票", async (_, route) => {
    const { props } = automaticSpecialSetup("refund");
    await selectEntryMerchant("7-Eleven");
    const form = assertUnlinked("refund");
    const original = [...new FormData(form).entries()];
    clickSelectOriginal("refund");
    await chooseOriginal("refund");
    expect([...new FormData(form).entries()]).toEqual(original);
    if (route === "backdrop") {
      const backdrop = document.querySelector(
        ".MuiDrawer-root .MuiBackdrop-root",
      );
      expect(backdrop).not.toBeNull();
      fireEvent.click(backdrop!);
    } else {
      click(route);
    }
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "取消" })).toBeNull(),
    );
    expect([...new FormData(form).entries()]).toEqual(original);
    assertUnlinked("refund");
    click("关闭记账");
    await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
  });

  it("点分类名进入退款页，删除自动明细后关闭不提醒", async () => {
    const { props } = automaticSpecialSetup("refund");
    await selectEntryMerchant("7-Eleven");
    const line = receiptLine("编辑明细 1");
    fireEvent.click(within(line).getByRole("button", { name: "退款" }));
    expect(
      screen.getByRole("button", { name: "明细类型退款" }),
    ).toHaveAttribute("aria-pressed", "true");
    click("取消");
    fireEvent.click(await screen.findByRole("button", { name: "删除明细 1" }));
    expect(screen.queryByText("还没选原支出")).toBeNull();
    click("关闭记账");
    await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
  });

  it("自动带出退款与报销时，选择按钮名称区分明细类型和序号", async () => {
    quickSetup({
      itemsOptions: { ...receiptItemsOptions, categoryOptions: categories },
      suggestions: {
        ...quickSuggestions,
        automaticCategoryIds: ["refund-system", "reimbursement-system"],
        quickAmounts: [],
      },
    });
    await selectEntryMerchant("7-Eleven");
    for (const [index, kind] of kinds.entries()) {
      const row = receiptLine(`编辑明细 ${index + 1}`);
      expect(
        within(row).getByRole("button", {
          name: selectOriginalLabel(kind, index + 1),
        }),
      ).toBeVisible();
      expect(row).toHaveTextContent(
        kind === "refund" ? "退款收入" : "报销收入",
      );
    }
    click("保存记账");
    for (const kind of kinds) {
      expect(
        screen.getByRole("button", {
          name: `请为${kind === "refund" ? "退款" : "报销"}明细选择原支出`,
        }),
      ).toBeInTheDocument();
    }
  });

  it("自动退款手动选择原支出后金额键盘不使用历史常用金额", async () => {
    automaticSpecialSetup("refund");
    await selectEntryMerchant("7-Eleven");
    clickSelectOriginal("refund");
    await chooseOriginal("refund");
    click("确定");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "取消" })).toBeNull(),
    );
    click("修改明细 1 金额：+ ¥3,280");
    expect(await screen.findByLabelText("金额计算器")).toBeInTheDocument();
    expect(screen.queryByText("上次 ¥999")).toBeNull();
  });
});

describe("TransactionStepFlow 页内新增", () => {
  async function setupCreationFlow(
    initialPayments: TransactionFormInitialValues["payments"] = receiptCreationPayments,
    creation = receiptCreationData(),
  ) {
    const view = renderEntryComponent(
      <ReceiptCreationProvider data={creation}>
        <TransactionStepFlow
          {...flowFixture}
          suggestionsMerchantId="seven"
          suggestions={emptySuggestions}
          itemsOptions={{
            ...receiptItemsOptions,
            initialItems: [{ categoryId: "lunch", amount: "800" }],
            initialPayments,
          }}
        />
      </ReceiptCreationProvider>,
    );
    await selectEntryMerchant("7-Eleven");
    return { ...view, form: saveButton().closest("form")! };
  }

  it("从小票商家抽屉新增后自动选中并留在原小票，成功提示挂载到 body", async () => {
    const { container, form } = await setupCreationFlow([
      { accountId: "paypay", amount: null },
    ]);
    const flowDialog = screen.getByRole("dialog");
    expectInBodyPortal(flowDialog, ".MuiDialog-root", container);
    click("修改商家：7-Eleven");
    openPickerMenuItem("新增商家");
    const feedback = await submitReceiptCreation("merchant", "新商家");
    expectInBodyPortal(feedback, ".MuiSnackbar-root", container, flowDialog);
    fireEvent.click(await screen.findByRole("button", { name: "完成" }));
    await screen.findByRole("button", { name: "修改商家：新商家" });
    expect(saveButton().closest("form")).toBe(form);
    expect(new FormData(form).getAll("itemAmount")).toEqual(["800"]);
    expect(new FormData(form).get("accountId")).toBe("paypay");
  });

  it("新增小分类内选择图标及后退只影响当前弹层", async () => {
    const { form } = await setupCreationFlow(
      [{ accountId: "paypay", amount: null }],
      receiptCategoryCreationData(),
    );
    const before = [...new FormData(form).entries()];
    click("添加明细");
    openPickerMenuItem("新增分类", "餐饮");
    const name = await screen.findByRole("textbox", { name: "分类名称" });
    const editor = name.closest(".MuiDialog-root")!;
    fireEvent.change(name, { target: { value: "分类草稿" } });
    click("选择图标");
    const picker = await screen.findByRole("dialog", { name: "选择图标" });
    expect(
      Number(getComputedStyle(picker.closest(".MuiDialog-root")!).zIndex),
    ).toBeGreaterThanOrEqual(Number(getComputedStyle(editor).zIndex));
    expect(
      editor.compareDocumentPosition(picker) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await backFromGuard();
    await waitFor(() => expect(picker).not.toBeInTheDocument());
    expect(name).toHaveValue("分类草稿");
    await backFromGuard();
    await screen.findByRole("dialog", { name: "尚未保存" });
    click("放弃修改");
    await waitFor(() => expect(editor).not.toBeInTheDocument());
    expect(
      await screen.findByRole("heading", { name: "添加明细" }),
    ).toBeVisible();
    expect([...new FormData(form).entries()]).toEqual(before);
    await backFromGuard();
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "添加明细" })).toBeNull(),
    );
    expect(saveButton().closest("form")).toBe(form);
  });

  it("记一笔新增小分类后留在明细抽屉，确定后写入小票", async () => {
    const { form } = await setupCreationFlow(
      [{ accountId: "paypay", amount: null }],
      receiptCategoryCreationData(),
    );
    click("添加明细");
    await createReceiptCategory();
    click("确定");
    await screen.findByLabelText("金额计算器");
    expect(new FormData(form).getAll("itemCategoryId")).toEqual([
      "lunch",
      "new-category",
    ]);
  });

  it.each([1, 2])(
    "在新增小票第 %i 行取消不改内容，保存后只替换发起行",
    async (row) => {
      const { form } = await setupCreationFlow();
      const before = [...new FormData(form).entries()];
      click(`更换支付账户 ${row}`);
      click("新增账户");
      fireEvent.change(await screen.findByLabelText(/账户名称/), {
        target: { value: "取消的内容" },
      });
      click("取消");
      click("放弃修改");
      await screen.findByRole("button", { name: "新增账户" });
      expect([...new FormData(form).entries()]).toEqual(before);
      click("新增账户");
      await submitReceiptCreation("account", "新账户");
      await screen.findByRole("button", { name: `更换支付账户 ${row}` });
      expectCreatedReceiptPayment(form, row);
    },
  );
  it("后退先确认全屏商家自身，放弃后保留父小票和抽屉搜索，再后退只关抽屉", async () => {
    const { container, form } = await setupCreationFlow();
    const before = [...new FormData(form).entries()];
    click("修改商家：7-Eleven");
    const search = screen.getByRole("textbox", { name: "搜索商家" });
    fireEvent.change(search, { target: { value: "LIFE新店" } });
    click("新增商家“LIFE新店”");
    const name = await screen.findByLabelText(/商家名称/);
    fireEvent.change(name, { target: { value: "子层草稿" } });
    const editor = name.closest(".MuiDialog-root")!;
    await backFromGuard();
    const confirmation = await screen.findByRole("dialog", {
      name: "尚未保存",
    });
    expectInBodyPortal(
      confirmation,
      ".MuiDialog-root",
      container,
      editor as HTMLElement,
    );
    expect(
      Number(getComputedStyle(confirmation.closest(".MuiDialog-root")!).zIndex),
    ).toBeGreaterThan(Number(getComputedStyle(editor).zIndex));
    click("继续编辑");
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull(),
    );
    expect(name).toHaveValue("子层草稿");
    await backFromGuard(2);
    await screen.findByRole("dialog", { name: "尚未保存" });
    click("放弃修改");
    await waitFor(() => expect(editor).not.toBeInTheDocument());
    expect(screen.getByRole("textbox", { name: "搜索商家" })).toBe(search);
    expect(search).toHaveValue("LIFE新店");
    expect([...new FormData(form).entries()]).toEqual(before);
    await backFromGuard();
    await waitMerchantDrawerClosed();
    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
    expect(saveButton().closest("form")).toBe(form);
    // 父小票只有自动初始值，不再安装未保存哨兵，普通后退即可离开。
    await act(async () => window.history.back());
    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
  });
  it("全屏商家预填是初值，输入还原后后退仍要确认，放弃后不改父数据", async () => {
    const { form } = await setupCreationFlow();
    const before = [...new FormData(form).entries()];
    click("修改商家：7-Eleven");
    fireEvent.change(screen.getByRole("textbox", { name: "搜索商家" }), {
      target: { value: "预填名称" },
    });
    click("新增商家“预填名称”");
    const name = await screen.findByLabelText(/商家名称/);
    expect(name).toHaveValue("预填名称");
    fireEvent.change(name, { target: { value: "修改" } });
    fireEvent.change(name, { target: { value: "预填名称" } });
    await backFromGuard();
    fireEvent.click(
      within(await screen.findByRole("dialog", { name: "尚未保存" })).getByRole(
        "button",
        { name: "放弃修改" },
      ),
    );
    await screen.findByRole("button", { name: "新增商家“预填名称”" });
    expect([...new FormData(form).entries()]).toEqual(before);
  });
  it.each(["备注", "支付账户", "金额", "明细"])(
    "后退按%s编辑层的取消语义关闭，不确认父小票",
    async (kind) => {
      const { form } = await setupCreationFlow();
      if (kind === "备注") click("修改备注：添加备注");
      if (kind === "支付账户") click("更换支付账户 1");
      if (kind === "金额") {
        fireEvent.click(
          screen.getByRole("button", { name: /^修改明细 1 金额/ }),
        );
        await screen.findByLabelText("金额计算器");
      }
      if (kind === "明细") click("编辑明细 1");
      await backFromGuard();
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "关闭记账" })).toBeVisible(),
      );
      expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
      expect(saveButton().closest("form")).toBe(form);
    },
  );
  it("新增账户的金额键盘后退丢弃草稿，第二次后退关闭干净的账户层", async () => {
    const { form } = await setupCreationFlow();
    const before = [...new FormData(form).entries()];
    click("更换支付账户 1");
    click("新增账户");
    const balance = await screen.findByLabelText("初始金额");
    fireEvent.focus(balance);
    await screen.findByLabelText("金额计算器");
    pressItemAmountKey("8");
    await backFromGuard();
    await waitKeypadClosed();
    expect(balance).toHaveValue("0");
    await backFromGuard();
    await screen.findByRole("button", { name: "新增账户" });
    expect(screen.queryByRole("dialog", { name: "尚未保存" })).toBeNull();
    expect([...new FormData(form).entries()]).toEqual(before);
  });
});

describe("TransactionStepFlow 关联明细确定后带出", () => {
  const originalExpenses: TransactionRefundCandidate[] = [
    {
      id: "link-original-a",
      transactionRecordId: "link-record-a",
      categoryName: "原支出 A",
      parentCategoryName: "购物",
      amount: "1200",
      refundedAmount: "0",
      reimbursementAmount: "0",
      remainingRefundableAmount: "1200",
      accountCurrency: "JPY",
      accountId: "cash",
      accountName: "现金",
      merchantId: "life",
      merchantName: "LIFE超市",
      transactionAt: "2026-11-01T09:00:00Z",
    },
    {
      id: "link-original-b",
      transactionRecordId: "link-record-b",
      categoryName: "原支出 B",
      parentCategoryName: "购物",
      amount: "800",
      refundedAmount: "0",
      reimbursementAmount: "0",
      remainingRefundableAmount: "800",
      accountCurrency: "JPY",
      accountId: "paypay",
      accountName: "PayPay",
      merchantId: "seven",
      merchantName: "7-Eleven",
      transactionAt: "2026-11-02T09:00:00Z",
    },
  ];

  const linkCategories = [
    ...receiptItemsOptions.categoryOptions,
    {
      id: "system-refund",
      name: "退款",
      parentId: "special-income",
      parentName: "特殊收入",
      systemKey: "refund" as const,
      type: "income" as const,
    },
    {
      id: "system-reimbursement",
      name: "报销",
      parentId: "special-income",
      parentName: "特殊收入",
      systemKey: "reimbursement" as const,
      type: "income" as const,
    },
  ];

  // 测真实抽屉与小票：候选服务端读取只替换为可控数据源。
  const loadLinkedPage = async (input: TransactionLinkCandidatePageInput) => ({
    items: input.settled
      ? []
      : originalExpenses.filter(
          (candidate) =>
            (!input.currency || candidate.accountCurrency === input.currency) &&
            (!input.query || candidate.categoryName.includes(input.query)),
        ),
    nextOffset: null,
    settledCount: 0,
  });

  function setupLinkedFlow(overrides: Partial<TransactionStepFlowProps> = {}) {
    return setup({
      suggestions: emptySuggestions,
      suggestionsMerchantId: "seven",
      itemsOptions: {
        ...receiptItemsOptions,
        categoryOptions: linkCategories,
        loadRefundPageAction: loadLinkedPage,
        loadReimbursementPageAction: loadLinkedPage,
      },
      ...overrides,
    });
  }

  async function selectOriginal(
    kind: "refund" | "reimbursement",
    original: "A" | "B" = "A",
  ) {
    click("添加明细");
    fireEvent.click(
      await screen.findByRole("button", {
        name: `明细类型${kind === "refund" ? "退款" : "报销"}`,
      }),
    );
    fireEvent.click(
      await screen.findByRole("button", {
        name: `选择${kind === "refund" ? "退款" : "报销"}明细 原支出 ${original}`,
      }),
    );
  }

  function expectEmptyReceipt() {
    // 抽屉打开时背后的小票带 aria-hidden，仍要检查它的真实内容。
    expect(
      screen.getByRole("button", {
        name: "修改商家：请选择商家",
        hidden: true,
      }),
    ).toBeInTheDocument();
    const form = screen
      .getByRole("button", { name: "保存记账", hidden: true })
      .closest("form")!;
    expect(new FormData(form).get("accountId")).toBe("");
    expect(
      screen.queryByRole("button", { name: /更换收款账户 1/, hidden: true }),
    ).toBeNull();
  }

  it.each(["refund", "reimbursement"] as const)(
    "%s选原支出不改变小票，确定后才写入商家和收款账户",
    async (kind) => {
      setupLinkedFlow();
      await selectOriginal(kind);
      expectEmptyReceipt();
      click("确定");
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "修改商家：LIFE超市" }),
        ).toBeInTheDocument(),
      );
      expect(receiptLine("更换收款账户 1")).toHaveTextContent("现金");
      expect(new FormData(saveButton().closest("form")!).get("accountId")).toBe(
        "cash",
      );
    },
  );

  it.each(["取消", "关闭", "遮罩"] as const)(
    "点选退款原支出后通过%s关闭抽屉，小票商家和账户仍为空",
    async (closeType) => {
      setupLinkedFlow();
      await selectOriginal("refund");
      expectEmptyReceipt();
      if (closeType === "遮罩") {
        const backdrop = document.querySelector(
          ".MuiDrawer-root .MuiBackdrop-root",
        );
        expect(backdrop).not.toBeNull();
        fireEvent.mouseDown(backdrop!);
        fireEvent.click(backdrop!);
      } else {
        click(closeType);
      }
      await waitFor(() =>
        expect(screen.queryByRole("heading", { name: "添加明细" })).toBeNull(),
      );
      expectEmptyReceipt();
    },
  );

  it("报销选原支出后取消，不写入商家和收款账户", async () => {
    setupLinkedFlow();
    await selectOriginal("reimbursement");
    expectEmptyReceipt();
    click("取消");
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "添加明细" })).toBeNull(),
    );
    expectEmptyReceipt();
  });

  it("同一抽屉改选原支出，确定前不改小票，确定后只用最终候选", async () => {
    setupLinkedFlow();
    await selectOriginal("refund");
    fireEvent.click(
      screen.getByRole("button", { name: "选择退款明细 原支出 B" }),
    );
    expectEmptyReceipt();
    click("确定");
    await screen.findByRole("button", { name: "修改商家：7-Eleven" });
    expect(receiptLine("更换收款账户 1")).toHaveTextContent("PayPay");
  });

  it("小票已有商家和账户时，报销确定后均不覆盖", async () => {
    setupLinkedFlow();
    await selectEntryMerchant("7-Eleven");
    await addEntryPaymentAccount("PayPay JPY");
    expect(receiptLine("更换支付账户 1")).toHaveTextContent("PayPay");
    await selectOriginal("reimbursement");
    expect(
      screen.getByRole("button", {
        name: "修改商家：7-Eleven",
        hidden: true,
      }),
    ).toBeInTheDocument();
    click("确定");
    await screen.findByRole("button", { name: "修改商家：7-Eleven" });
    expect(receiptLine("更换收款账户 1")).toHaveTextContent("PayPay");
    expect(new FormData(saveButton().closest("form")!).get("accountId")).toBe(
      "paypay",
    );
  });

  it("编辑已有退款明细改选原支出时也等到确定才带出", async () => {
    setupLinkedFlow({
      itemsOptions: {
        ...receiptItemsOptions,
        categoryOptions: linkCategories,
        loadRefundPageAction: loadLinkedPage,
        loadReimbursementPageAction: loadLinkedPage,
        initialItems: [
          {
            categoryId: "system-refund",
            amount: "200",
            refundCandidate: originalExpenses[0],
          },
        ],
      },
    });
    click("编辑明细 1");
    fireEvent.click(
      await screen.findByRole("button", {
        name: "选择退款明细 原支出 B",
      }),
    );
    expectEmptyReceipt();
    click("保存修改");
    await screen.findByRole("button", { name: "修改商家：7-Eleven" });
    expect(receiptLine("更换收款账户 1")).toHaveTextContent("PayPay");
  });
});

describe("从旧记录发起的草稿", () => {
  function setupOffsetDraft(
    entry = offsetEntry,
    overrides: Partial<TransactionStepFlowProps> = {},
  ) {
    return quickSetup({
      offsetEntry: entry,
      itemsOptions: {
        ...offsetItemsOptions,
        loadRefundPageAction: loadCandidatePage,
        loadReimbursementPageAction: loadReimbursementPage,
      },
      ...overrides,
    });
  }
  it.each([
    [["cny", "paypay"], "PayPay"],
    [["cny"], "现金"],
    [[], "现金"],
  ] as const)(
    "首次手选报销商家按同币种推荐账户或原账户回退：%j",
    async (recommendedAccountIds, accountName) => {
      setupOffsetDraft(
        {
          ...offsetEntry,
          kind: "reimbursement",
          merchantId: null,
          accountId: "cash",
          candidates: [offsetEntry.candidates[0]],
        },
        {
          suggestions: {
            ...quickSuggestions,
            recommendedAccountIds: [...recommendedAccountIds],
          },
        },
      );
      await screen.findByRole("textbox", { name: "搜索商家" });
      fireEvent.click(screen.getAllByRole("button", { name: "7-Eleven" })[0]);
      await waitFor(() =>
        expect(receiptLine("更换收款账户 1")).toHaveTextContent(accountName),
      );
      expect(
        screen.getAllByRole("button", { name: /编辑明细 \d/ }),
      ).toHaveLength(1);
      expectAutomaticNotice(false);
    },
  );
  it("单条直接预填剩余金额，不应用记账习惯，换原支出不跟随商家账户", async () => {
    setupOffsetDraft({
      ...offsetEntry,
      candidates: [offsetEntry.candidates[0]],
    });
    expect(screen.getByText(/记录退款：7-Eleven/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "编辑明细 1" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("正在按习惯准备明细…")).toBeNull();
    expect(screen.queryByText(/已按记账习惯/)).toBeNull();
    click("编辑明细 1");
    const different = await screen.findByRole("button", {
      name: /咖啡豆 2 袋/,
    });
    fireEvent.click(different);
    click("保存修改");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "保存修改" })).toBeNull(),
    );
    expect(
      await screen.findByRole("button", { name: /修改商家：7-Eleven/ }),
    ).toBeInTheDocument();
    expect(receiptLine("更换收款账户 1")).toHaveTextContent("PayPay");
  });
  it("多条自动打开抽屉并预选第一条，取消后为空小票；再次打开来源仍在前面", async () => {
    setupOffsetDraft();
    const first = await screen.findByRole("button", { name: /旧午餐/ });
    expect(first).toHaveAttribute("aria-pressed", "true");
    click("取消");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "确定" })).toBeNull(),
    );
    expect(screen.queryByRole("button", { name: "编辑明细 1" })).toBeNull();
    click("添加明细");
    const source = await screen.findByRole("button", { name: /旧午餐/ });
    fireEvent.click(source);
    click("确定");
    await screen.findByRole("button", { name: "编辑明细 1" });
    click("添加明细");
    const nextSource = await screen.findByRole("button", { name: /旧咖啡/ });
    const lockedGroup = screen.getByRole("button", {
      name: /已在小票上/,
    });
    expect(lockedGroup).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(lockedGroup);
    const lockedSource = screen.getByRole("button", { name: /旧午餐/ });
    fireEvent.click(screen.getByRole("button", { name: /其他支出/ }));
    const otherRecord = await screen.findByRole("button", {
      name: /USB-C 充电器/,
    });
    expect(lockedSource).toBeDisabled();
    expect(
      lockedSource.compareDocumentPosition(nextSource) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      nextSource.compareDocumentPosition(otherRecord) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
  it("报销没有推荐商家时先让用户选商家，之后预选来源且不应用记账习惯", async () => {
    setupOffsetDraft({
      ...offsetEntry,
      kind: "reimbursement",
      merchantId: null,
    });
    await screen.findByRole("textbox", { name: "搜索商家" });
    expect(screen.queryByRole("button", { name: /旧午餐/ })).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "7-Eleven" })[0]);
    const candidate = await screen.findByRole("button", { name: /旧午餐/ });
    expect(candidate).toHaveAttribute("aria-pressed", "true");
    click("取消");
    expect(screen.queryByRole("button", { name: "编辑明细 1" })).toBeNull();
    expect(screen.queryByText("正在按习惯准备明细…")).toBeNull();
  });
  it("取消首次商家选择后手动添加明细，不因自动补全商家再次打开初始抽屉", async () => {
    setupOffsetDraft({
      ...offsetEntry,
      kind: "reimbursement",
      merchantId: null,
    });
    await screen.findByRole("textbox", { name: "搜索商家" });
    fireEvent.click(screen.getByRole("button", { name: "关闭选择商家编辑" }));
    await waitFor(() =>
      expect(screen.queryByRole("textbox", { name: "搜索商家" })).toBeNull(),
    );
    click("添加明细");
    fireEvent.click(await screen.findByRole("button", { name: /旧午餐/ }));
    click("确定");
    expect(
      await screen.findByRole("button", { name: "保存记账" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "编辑明细 1" }),
    ).toBeInTheDocument();
  });
  it("页面数据刷新不替换草稿来源，后续添加仍优先显示原记录", async () => {
    const { rerender, props } = setupOffsetDraft();
    await screen.findByRole("button", { name: /旧午餐/ });
    click("取消");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "确定" })).toBeNull(),
    );
    rerender(<TransactionStepFlow {...props} offsetEntry={null} />);
    expect(screen.getByText(/记录退款：7-Eleven/)).toBeInTheDocument();
    click("添加明细");
    expect(
      await screen.findByRole("button", { name: /旧午餐/ }),
    ).toBeInTheDocument();
  });
});
