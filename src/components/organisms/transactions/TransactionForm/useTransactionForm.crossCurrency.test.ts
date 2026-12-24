import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TransactionOffsetEntry } from "internal/transaction";
import type {
  TransactionAccountOption,
  TransactionCategoryOption,
  TransactionMerchantOption,
  TransactionRefundCandidate,
} from "types/transactions";
import { useTransactionForm } from "./useTransactionForm";
import { useLinkExchangeRates } from "./useLinkExchangeRates";
import { TransactionOffsetEntryContext } from "../TransactionOffsetEntry/TransactionOffsetEntry";
import { buildOffsetEntryDraft } from "../TransactionOffsetEntry/offsetEntryDraft";

const mocks = vi.hoisted(() => ({ fetchDaily: vi.fn(), markDirty: vi.fn() }));
vi.mock("lib/api/clientQuery", () => ({ fetchClientJson: mocks.fetchDaily }));
vi.mock(
  "organisms/transactions/EditTransactionDirtyContext/EditTransactionDirtyContext",
  () => ({ useEditTransactionDirty: () => mocks.markDirty }),
);

const accountOptions: TransactionAccountOption[] = [
  { id: "cny", currency: "CNY", name: "收款账户" },
  { id: "jpy", currency: "JPY", name: "付款账户" },
];
const categoryOptions: TransactionCategoryOption[] = [
  {
    id: "income",
    type: "income",
    name: "收入",
    parentId: null,
    parentName: null,
  },
  {
    id: "refund",
    type: "income",
    name: "退款",
    parentId: "income",
    parentName: "收入",
    systemKey: "refund",
  },
];
const merchantOptions: TransactionMerchantOption[] = [
  { id: "amazon", name: "Amazon", icon_url: null },
];
const original: TransactionRefundCandidate = {
  id: "original-item",
  transactionRecordId: "original-record",
  accountId: "jpy",
  accountCurrency: "JPY",
  amount: "2000",
  remainingRefundableAmount: "2000",
  refundedAmount: "0",
  merchantId: "amazon",
  categoryName: "键盘",
  parentCategoryName: "数码",
  transactionAt: "2026-11-19T09:00:00+09:00",
};
function useForm(accountId = "cny") {
  return useTransactionForm({
    accountOptions,
    categoryOptions,
    merchantOptions,
    initialValues: {
      type: "income",
      merchantId: "amazon",
      note: "",
      items: [],
      payments: [{ accountId, amount: null }],
      transactionAt: "2026-11-20T09:00:00+09:00",
    },
  });
}
function renderOffsetForm(
  candidate: TransactionRefundCandidate,
  accountId: string,
  amount: string,
) {
  const entry = {
    kind: "refund",
    merchantId: "amazon",
    accountId: "jpy",
    candidates: [candidate],
  } satisfies TransactionOffsetEntry;
  const draft = buildOffsetEntryDraft(entry, categoryOptions);
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(
      TransactionOffsetEntryContext.Provider,
      { value: entry },
      children,
    );
  return renderHook(
    () =>
      useTransactionForm({
        accountOptions,
        categoryOptions,
        merchantOptions,
        initialValues: {
          ...draft,
          items: draft.items.map((item) => ({ ...item, amount })),
          payments: [{ accountId, amount: null }],
          transactionAt: "2026-12-15T09:00:00+09:00",
        },
      }),
    { wrapper },
  );
}
async function selectOriginal(
  result: { current: ReturnType<typeof useTransactionForm> },
  candidate = original,
) {
  act(() => result.current.openSheet());
  act(() => result.current.handlePickerModeChange("refund"));
  act(() => result.current.setPickerRefundCandidate(candidate));
  await waitFor(() => expect(mocks.fetchDaily).toHaveBeenCalledTimes(1));
}

describe("Issue #1147 跨币种候选默认金额", () => {
  beforeEach(() => {
    mocks.fetchDaily.mockReset();
    mocks.markDirty.mockClear();
  });

  it("第一次选原支出，汇率到达后自动换算剩余金额", async () => {
    let resolveDaily!: (value: { rate: number; rateDate: string }) => void;
    mocks.fetchDaily.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDaily = resolve;
        }),
    );
    const { result } = renderHook(useForm);
    await selectOriginal(result);
    expect(result.current.pickerAmount).toBe("");
    await act(async () =>
      resolveDaily({ rate: 23.8124, rateDate: "2026-11-20" }),
    );
    await waitFor(() => expect(result.current.pickerAmount).toBe("83.99"));
  });

  it("用户在汇率到达之前输入金额，不覆盖手动输入", async () => {
    let resolveDaily!: (value: { rate: number; rateDate: string }) => void;
    mocks.fetchDaily.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDaily = resolve;
        }),
    );
    const { result } = renderHook(useForm);
    await selectOriginal(result);
    act(() => result.current.setPickerAmount("70"));
    await act(async () =>
      resolveDaily({ rate: 23.8124, rateDate: "2026-11-20" }),
    );
    await waitFor(() =>
      expect(result.current.pickerRateUnavailable).toBe(false),
    );
    expect(result.current.pickerAmount).toBe("70");
  });

  it.each([
    ["84.00", "2000", 23.8124, "84.00", "0"],
    ["980", "23647", 24.1298, "980", "0"],
    ["40.00", "809", 23.5, "34.43", "5.57"],
  ])(
    "小票按实际抵消计算 %s CNY 的倒赚",
    async (amount, remaining, rate, folded, surplus) => {
      mocks.fetchDaily.mockResolvedValue({ rate, rateDate: "2026-11-20" });
      const { result } = renderHook(useForm);
      await selectOriginal(result, {
        ...original,
        amount: remaining,
        remainingRefundableAmount: remaining,
      });
      await waitFor(() =>
        expect(result.current.pickerRateUnavailable).toBe(false),
      );
      act(() => result.current.setPickerAmount(amount));
      act(() => {
        expect(result.current.handlePickerAdd()).toBe(true);
      });
      expect(result.current.itemSummaries[0]).toMatchObject({
        businessNetAmount: surplus,
        linkPreview: {
          actualTargetAmount: remaining,
          foldedBackAmount: folded,
          businessNetAmount: surplus,
        },
      });
    },
  );

  it("网络失败不等于无汇率，并支持重新请求", async () => {
    mocks.fetchDaily
      .mockRejectedValueOnce(new Error("network offline"))
      .mockResolvedValueOnce({ rate: 23.8124, rateDate: "2026-11-20" });
    const { result } = renderHook(() =>
      useLinkExchangeRates("CNY", "2026-11-20", ["JPY"]),
    );
    await waitFor(() => expect(result.current.getStatus("JPY")).toBe("failed"));
    act(() => result.current.retry());
    await waitFor(() =>
      expect(result.current.getStatus("JPY")).toBe("available"),
    );
    expect(result.current.getRate("JPY")?.rate).toBe(23.8124);
  });
});

describe("Issue #1202 记录退款入口的预览", () => {
  beforeEach(() => {
    mocks.fetchDaily.mockReset();
    mocks.markDirty.mockClear();
  });

  it.each([
    [
      "跨币种",
      "cny",
      { ...original, amount: "980", remainingRefundableAmount: "980" },
      "980",
      {
        businessNetAmount: "939.39",
        linkPreview: {
          actualTargetAmount: "980",
          foldedBackAmount: "40.61",
          businessNetAmount: "939.39",
        },
      },
    ],
    [
      "同币种",
      "jpy",
      { ...original, amount: "3280", remainingRefundableAmount: "3280" },
      "5000",
      { businessNetAmount: "1720" },
    ],
  ] as const)(
    "新建退款时%s不把预填明细算进原支出剩余",
    async (_label, accountId, candidate, amount, expected) => {
      mocks.fetchDaily.mockResolvedValue({
        rate: 24.1298,
        rateDate: "2026-12-11",
      });
      const { result } = renderOffsetForm(candidate, accountId, amount);
      await waitFor(() =>
        expect(result.current.transactionDate).toBe("2026-12-15"),
      );
      if (accountId === "cny") {
        await waitFor(() =>
          expect(result.current.itemSummaries[0]?.linkPreview).toBeDefined(),
        );
      }
      expect(result.current.itemSummaries[0]).toMatchObject(expected);
      if (accountId === "jpy") {
        expect(result.current.itemSummaries[0]?.linkPreview).toBeUndefined();
      }

      act(() =>
        result.current.openItemSheet(result.current.itemSummaries[0]!.id),
      );
      expect(
        result.current.resolveLinkCandidate(candidate)
          .remainingRefundableAmount,
      ).toBe(candidate.remainingRefundableAmount);
    },
  );

  it("跨币种退款剩余按完整换算额计算，结清不改变抵扣预览", async () => {
    mocks.fetchDaily.mockResolvedValue({
      rate: 24.1298,
      rateDate: "2026-12-11",
    });
    const candidate = {
      ...original,
      amount: "3280",
      remainingRefundableAmount: "3280",
    };
    const { result } = renderOffsetForm(candidate, "cny", "135");
    await waitFor(() =>
      expect(result.current.itemSummaries[0]?.remainingAfterPreviewAmount).toBe(
        "22",
      ),
    );
    act(() =>
      result.current.setManuallySettled(
        result.current.itemSummaries[0]!.id,
        true,
      ),
    );
    expect(result.current.itemSummaries[0]).toMatchObject({
      manuallySettled: true,
      remainingAfterPreviewAmount: "22",
      businessNetAmount: "0",
    });
  });

  it("汇率读取中标记明细状态且不生成预览金额", async () => {
    mocks.fetchDaily.mockImplementation(() => new Promise(() => {}));
    const candidate = {
      ...original,
      amount: "980",
      remainingRefundableAmount: "980",
    };
    const { result } = renderOffsetForm(candidate, "cny", "980");
    await waitFor(() => expect(mocks.fetchDaily).toHaveBeenCalledOnce());

    expect(result.current.itemSummaries[0]).toMatchObject({
      linkRateLoading: true,
      linkPreview: undefined,
      businessNetAmount: undefined,
    });
  });

  it("编辑已保存的跨币种退款仍沿用保存时的预览", async () => {
    mocks.fetchDaily.mockResolvedValue({
      rate: 24.1298,
      rateDate: "2026-12-11",
    });
    const savedLinkAllocation = {
      actualTargetAmount: "980",
      convertedAmount: "23647",
      foldedBackAmount: "40.61",
      incomeCurrency: "CNY",
      targetCurrency: "JPY",
      rate: 24.1298,
      rateDate: "2026-12-11",
    };
    const { result } = renderHook(() =>
      useTransactionForm({
        accountOptions,
        categoryOptions,
        merchantOptions,
        initialValues: {
          type: "income",
          merchantId: "amazon",
          note: "",
          transactionRecordId: "saved-refund-record",
          items: [
            {
              id: "saved-refund-item",
              amount: "980",
              categoryId: "refund",
              refundCandidate: {
                ...original,
                amount: "980",
                refundedAmount: "23647",
                remainingRefundableAmount: "-22667",
                isSettled: true,
              },
              businessNetAmount: "939.39",
              savedLinkAllocation,
            },
          ],
          payments: [{ accountId: "cny", amount: null }],
          transactionAt: "2026-12-15T09:00:00+09:00",
        },
      }),
    );

    await waitFor(() =>
      expect(result.current.itemSummaries[0]?.linkPreview).toBeDefined(),
    );
    expect(result.current.itemSummaries[0]).toMatchObject({
      businessNetAmount: "939.39",
      linkPreview: {
        ...savedLinkAllocation,
        businessNetAmount: "939.39",
      },
      linkRateLoading: false,
      remainingAfterPreviewAmount: "-22667",
    });
  });
});

describe("Issue #1397 换收款账户币种时换算退款金额", () => {
  beforeEach(() => {
    mocks.fetchDaily.mockReset();
    mocks.markDirty.mockClear();
  });

  function addRefund(result: {
    current: ReturnType<typeof useTransactionForm>;
  }) {
    act(() => result.current.openSheet());
    act(() => result.current.handlePickerModeChange("refund"));
    act(() => result.current.setPickerRefundCandidate(original));
    act(() => {
      expect(result.current.handlePickerAdd()).toBe(true);
    });
  }
  function changeAccount(
    result: { current: ReturnType<typeof useTransactionForm> },
    accountId: string,
  ) {
    act(() =>
      result.current.handlePaymentAccountChange(
        result.current.payments[0]!.key,
        accountId,
      ),
    );
  }

  it("同币种改成外币账户，汇率到达后换算成新币种", async () => {
    let resolveDaily!: (value: { rate: number; rateDate: string }) => void;
    mocks.fetchDaily.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDaily = resolve;
        }),
    );
    const { result } = renderHook(() => useForm("jpy"));
    addRefund(result);
    expect(result.current.itemSummaries[0]?.amount).toBe("2000");
    changeAccount(result, "cny");
    // 汇率读取中先不改数字。
    expect(result.current.itemSummaries[0]?.amount).toBe("2000");
    await act(async () =>
      resolveDaily({ rate: 23.8124, rateDate: "2026-11-20" }),
    );
    await waitFor(() =>
      expect(result.current.itemSummaries[0]?.amount).toBe("83.99"),
    );
    expect(mocks.fetchDaily).toHaveBeenCalledWith(
      expect.stringContaining("date=2026-11-20"),
      expect.anything(),
    );
  });

  it("外币改回原支出币种，直接得到原支出币种金额", async () => {
    mocks.fetchDaily.mockResolvedValue({
      rate: 23.8124,
      rateDate: "2026-11-20",
    });
    const { result } = renderHook(() => useForm("cny"));
    await selectOriginal(result);
    await waitFor(() => expect(result.current.pickerAmount).toBe("83.99"));
    act(() => {
      expect(result.current.handlePickerAdd()).toBe(true);
    });
    changeAccount(result, "jpy");
    await waitFor(() =>
      expect(result.current.itemSummaries[0]?.amount).toBe("2000"),
    );
    expect(mocks.fetchDaily).toHaveBeenCalledTimes(1);
  });

  it("新币种没有汇率时保持原数字", async () => {
    mocks.fetchDaily.mockResolvedValue({ rate: null, rateDate: null });
    const { result } = renderHook(() => useForm("jpy"));
    addRefund(result);
    changeAccount(result, "cny");
    await waitFor(() =>
      expect(result.current.itemSummaries[0]?.linkRateLoading).toBe(false),
    );
    expect(result.current.itemSummaries[0]?.amount).toBe("2000");
  });
});
