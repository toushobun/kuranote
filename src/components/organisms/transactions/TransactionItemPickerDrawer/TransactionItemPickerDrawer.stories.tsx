import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PickerColumnsProvider } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import { getLinkCandidateDefaultAmount } from "internal/transaction";
import { useState } from "react";
import {
  candidateItems,
  loadCandidatePage,
  loadReimbursementPage,
  loadMerchantPriorityPage,
  selectedCandidate,
  offPageCandidate,
} from "../TransactionLinkCandidatePanel/transactionLinkCandidateFixtures";
import { expect, userEvent, within } from "storybook/test";

import type { TransactionCategoryOption } from "types/transactions";

import type { CategoryPickerGroup } from "../TransactionForm/TransactionForm.types";
import { TransactionItemPickerDrawer } from "./TransactionItemPickerDrawer";

const categoryOptions: TransactionCategoryOption[] = [
  {
    id: "expense-gift",
    name: "份子钱",
    parentId: "expense-social",
    parentName: "人情",
    type: "expense",
  },
  {
    id: "expense-tip",
    name: "小费",
    parentId: "expense-social",
    parentName: "人情",
    type: "expense",
  },
  {
    id: "expense-game",
    name: "游戏",
    parentId: "expense-fun",
    parentName: "玩耍",
    type: "expense",
  },
  {
    id: "income-salary",
    name: "工资收入",
    parentId: "income-fixed",
    parentName: "固定收入",
    type: "income",
  },
];

const categoryGroups: CategoryPickerGroup[] = [
  {
    categories: categoryOptions.slice(0, 2),
    id: "expense-social",
    name: "人情",
  },
  {
    categories: categoryOptions.slice(2, 3),
    id: "expense-fun",
    name: "玩耍",
  },
  {
    categories: categoryOptions.slice(3),
    id: "income-fixed",
    name: "固定收入",
  },
];

const meta = {
  title: "Organisms/Transactions/TransactionItemPickerDrawer",
  component: TransactionItemPickerDrawer,
  args: {
    merchantId: "amazon",
    merchantName: "Amazon",
    loadRefundPageAction: loadCandidatePage,
    loadReimbursementPageAction: loadReimbursementPage,
    categoryGroups,
    filteredCategoryOptions: categoryOptions,
    onCategoryToggle: () => undefined,
    onClose: () => undefined,
    onGroupSelect: () => undefined,
    onPickerAdd: () => true,
    onRemoveItem: () => undefined,
    onSpecialStatusChange: () => undefined,
    open: true,
    pickerAmount: "1280",
    pickerCategoryId: "expense-tip",
    pickerErrors: {},
    selectedAccountCurrency: "JPY",
    selectedCategoryGroup: categoryGroups[0],
    pickerSpecialStatus: "pendingReimbursement",
    specialStatusEnabled: true,
  },
  render: function Render(args) {
    const [mode, setMode] = useState(args.pickerMode ?? "expense");
    const [candidate, setCandidate] = useState(
      args.pickerRefundCandidate ?? args.pickerReimbursementCandidate ?? null,
    );
    const [amount, setAmount] = useState(args.pickerAmount);
    return (
      <TransactionItemPickerDrawer
        {...args}
        pickerMode={mode}
        onPickerModeChange={(next) => {
          setMode(next);
          setCandidate(null);
        }}
        pickerRefundCandidate={candidate}
        pickerReimbursementCandidate={candidate}
        pickerAmount={amount}
        onPickerAmountChange={setAmount}
        onRefundItemChange={(item) => {
          setCandidate(item);
          setAmount(item ? getLinkCandidateDefaultAmount(item) : "");
        }}
        onReimbursementItemChange={(item) => {
          setCandidate(item);
          setAmount(item ? getLinkCandidateDefaultAmount(item) : "");
        }}
      />
    );
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof TransactionItemPickerDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MerchantHistoryAndLockedCandidate: Story = {
  name: "历史商家优先 · 已添加原支出锁定",
  args: {
    pickerMode: "refund",
    loadRefundPageAction: async (input) => ({
      ...(await loadCandidatePage(input)),
      items: input.settled
        ? []
        : [offPageCandidate, ...candidateItems.slice(0, 3)],
      historyMerchantIds: [offPageCandidate.merchantId ?? ""],
    }),
    lockedLinkAmounts: new Map([[offPageCandidate.id, "750"]]),
  },
};

export const Default: Story = {
  name: "选择分类",
};

export const IncomeCategoriesDisabled: Story = {
  name: "多账户支出：收入分类不可选",
  args: { disabledCategoryType: "income", pickerSpecialStatus: null },
};

export const ExpenseCategoriesDisabled: Story = {
  name: "多账户收入：支出分类不可选",
  args: {
    disabledCategoryType: "expense",
    pickerCategoryId: "system-refund",
    pickerMode: "refund",
    pickerSpecialStatus: null,
  },
};

export const CrossCurrencyReimbursement1147: Story = {
  name: "跨币种报销 · 84 CNY 折 2000 JPY · 整笔抵消",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: {
      ...selectedCandidate,
      amount: "2000",
      refundedAmount: "0",
      remainingRefundableAmount: "2000",
      accountCurrency: "JPY",
    },
    selectedAccountCurrency: "CNY",
    pickerAmount: "84.00",
    pickerLinkRate: { rate: 23.8124, rateDate: "2026-11-20" },
    pickerRateMissing: false,
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText(/按 11\/20 汇率/)).toBeVisible();
    await expect(body.queryByText(/算作收入/)).not.toBeInTheDocument();
  },
};

export const Refund: Story = {
  name: "退款 · 商家三笔支出 · 未选",
  args: { pickerMode: "refund" },
};
export const RefundWithoutAccount: Story = {
  name: "退款 · 未选收款账户可先选原支出",
  args: {
    pickerMode: "refund",
    pickerAmount: "",
    selectedAccountCurrency: undefined,
  },
};
export const RefundFallback: Story = {
  name: "退款 · 回退全部",
  args: {
    pickerMode: "refund",
    loadRefundPageAction: loadMerchantPriorityPage,
  },
};
export const Reimbursement: Story = {
  name: "报销 · 已选且金额已填",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: selectedCandidate,
    pickerAmount: "3280",
  },
};
export const Income: Story = {
  name: "收入",
  args: {
    pickerMode: "income",
    pickerCategoryId: "income-salary",
    selectedCategoryGroup: categoryGroups[2],
  },
};
export const SpecialStatusOff: Story = {
  name: "特殊状态关闭",
  args: { specialStatusEnabled: false },
};
export const MultiAccount: Story = {
  name: "多账户 · 禁用收入退款报销",
  args: { multiAccount: true },
};

export const EditOffPageSelection: Story = {
  name: "编辑 · 已关联原支出不在首页",
  args: {
    pickerMode: "refund",
    pickerModeLocked: true,
    editingItemId: 1,
    pickerRefundCandidate: offPageCandidate,
    pickerAmount: "3280",
  },
};

export const RefundPartiallySettled: Story = {
  name: "退款 · 部分退款自动填剩余",
  args: {
    pickerMode: "refund",
    pickerRefundCandidate: {
      ...selectedCandidate,
      id: "partially-settled",
      amount: "5000",
      refundedAmount: "2000",
      remainingRefundableAmount: "3000",
    },
    pickerAmount: "3000",
  },
};

export const RefundFullySettled: Story = {
  name: "退款 · 已全额退款显示零金额",
  args: {
    pickerMode: "refund",
    pickerRefundCandidate: {
      ...selectedCandidate,
      id: "fully-settled",
      refundedAmount: "3280",
      remainingRefundableAmount: "0",
      isSettled: true,
    },
    pickerAmount: "",
  },
};

const partiallyRefundedStorageBox = {
  ...candidateItems[2],
  refundedAmount: "1080",
  remainingRefundableAmount: "500",
};

export const RefundWithSurplus1078: Story = {
  name: "退款 · 剩余 ¥500 / 输入 ¥1,200 / 超额 ¥700",
  args: {
    pickerMode: "refund",
    pickerRefundCandidate: partiallyRefundedStorageBox,
    pickerAmount: "1200",
    loadRefundPageAction: async (input) => {
      const page = await loadCandidatePage(input);
      return {
        ...page,
        items: page.items.map((item) =>
          item.id === partiallyRefundedStorageBox.id
            ? partiallyRefundedStorageBox
            : item,
        ),
      };
    },
  },
};

export const ReimbursementFullySettled1078: Story = {
  name: "报销 · 原支出已抵完，后续计入收入",
  args: {
    pickerMode: "reimbursement",
    pickerReimbursementCandidate: {
      ...selectedCandidate,
      remainingRefundableAmount: "0",
      isSettled: true,
    },
    pickerAmount: "",
  },
};

export const SearchCategories: Story = {
  name: "搜索分类只保留匹配分段",
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(
      await body.findByRole("textbox", { name: "搜索小分类" }),
      "游戏",
    );
  },
};

export const ThreeColumns: Story = {
  name: "每行 3 个",
  decorators: [
    (Story) => (
      <PickerColumnsProvider initialPreferences={{ categoryPickerColumns: 3 }}>
        <Story />
      </PickerColumnsProvider>
    ),
  ],
};

export const SixColumns: Story = {
  name: "每行 6 个",
  decorators: [
    (Story) => (
      <PickerColumnsProvider initialPreferences={{ categoryPickerColumns: 6 }}>
        <Story />
      </PickerColumnsProvider>
    ),
  ],
};

export const SettingsMenu: Story = {
  name: "设置菜单 · 每行 4 个",
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement.ownerDocument.body).findByRole("button", {
        name: "设置",
      }),
    );
  },
};

export const ReimbursementMultiSelect1591: Story = {
  name: "报销 · 一次勾选多笔（#1591）",
  args: { pickerMode: "reimbursement" },
  render: function Render(args) {
    const [selection, setSelection] = useState(candidateItems.slice(0, 2));
    return (
      <TransactionItemPickerDrawer
        {...args}
        onPickerModeChange={() => undefined}
        onPickerAmountChange={() => undefined}
        pickerReimbursementCandidate={selection[0] ?? null}
        pickerAmount={selection[0]?.remainingRefundableAmount ?? ""}
        pickerLinkSelection={selection}
        pickerLinkSelectionTotal={String(
          selection.reduce(
            (sum, item) => sum + Number(item.remainingRefundableAmount),
            0,
          ),
        )}
        onLinkCandidateToggle={(_kind, item) =>
          setSelection((current) =>
            current.some((entry) => entry.id === item.id)
              ? current.filter((entry) => entry.id !== item.id)
              : [...current, item],
          )
        }
      />
    );
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText("已选 2 笔")).toBeVisible();
    await expect(body.getByRole("button", { name: "添加 2 条" })).toBeEnabled();
  },
};
