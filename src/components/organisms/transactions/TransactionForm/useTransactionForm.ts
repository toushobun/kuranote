"use client";
import { useReceiptTemplateMode } from "organisms/transactions/ReceiptParts/ReceiptTemplateMode";
import {
  isDiscountSystemKey,
  isExpenseSystemItemKey,
} from "utils/categorySystemKeys";
import {
  adjustLinkCandidate,
  getLinkCandidateDefaultAmount,
} from "internal/transaction";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import { useDirtySnapshot } from "molecules/ui/UnsavedChangesDialog/useDirtySnapshot";

import { useEditTransactionDirty } from "organisms/transactions/EditTransactionDirtyContext/EditTransactionDirtyContext";
import type {
  TransactionAccountOption,
  TransactionBusinessStatus,
  TransactionCategoryOption,
  TransactionMerchantOption,
  TransactionRefundCandidate,
  TransactionType,
} from "types/transactions";
import {
  transactionFormValidationMessages,
  type TransactionLinkKind,
} from "utils/transactionMessages";
import {
  resolveTransactionBusinessStatus,
  formatRefundMinorUnits,
  summarizeRefundAllocationAmounts,
  summarizeReimbursementAllocationAmounts,
  toRefundMinorUnits,
  toSignedBusinessNetMinorUnits,
  transactionPaymentValidationErrorMessages,
  getMultiAccountItemType,
  hasTransactionItemOffset,
  validateTransactionPayments,
} from "internal/transaction";
import {
  composeTransactionDateTimeLocalValue,
  formatDateTimeLocalInputValue,
  getNowDateTimeLocalValue,
  splitDateTimeLocalValue,
} from "utils/transactions";

import {
  reconcileTransactionPayments,
  useTransactionPaymentFields,
} from "../TransactionPaymentFields/useTransactionPaymentFields";
import type {
  TransactionFormInitialValues,
  TransactionFormItem,
  TransactionItemSummary,
  TransactionPickerErrors,
} from "./TransactionForm.types";
import { useTransactionOffsetEntry } from "../TransactionOffsetEntry/TransactionOffsetEntry";
import { offsetEntryCandidates } from "../TransactionOffsetEntry/offsetEntryDraft";
import { shouldFollowLinkedField } from "./linkedFieldAutoFill";
import { sumLinkAmounts, toggleLinkSelection } from "./linkMultiSelect";
import { useLinkExchangeRates } from "./useLinkExchangeRates";
import {
  convertLinkAmountForAccountCurrency,
  previewCrossCurrencyLink,
  type LinkExchangeRate,
} from "./crossCurrencyLinkPreview";
import {
  prefillTransferTargetAmount,
  divideAmountByExchangeRate,
} from "../TransferReceipt/transferCurrency";
import {
  buildCategoryPickerGroups,
  getDefaultPickerCategory,
  getFirstEnabledCategoryId,
  getMissingIncomeLinkKind,
  isValidMoneyText,
  isValidTemplateFormItem,
  isValidTransactionFormItem,
} from "./TransactionForm.utils";

type UseTransactionFormOptions = {
  accountOptions: TransactionAccountOption[];
  categoryOptions: TransactionCategoryOption[];
  merchantOptions: TransactionMerchantOption[];
  initialValues: TransactionFormInitialValues;
  onPickerItemCommit?: (itemId: number) => void;
};

export function useTransactionForm({
  accountOptions,
  categoryOptions,
  initialValues,
  merchantOptions,
  onPickerItemCommit,
}: UseTransactionFormOptions) {
  const templateMode = useReceiptTemplateMode();
  const offsetEntry = useTransactionOffsetEntry();
  const initialOffsetCandidates = offsetEntry
    ? offsetEntryCandidates(offsetEntry)
    : [];
  const initialOffsetPicker =
    initialOffsetCandidates.length > 1 ? initialOffsetCandidates[0] : null;
  const reportEditDirty = useEditTransactionDirty();
  const nextItemIdRef = useRef(initialValues.items.length + 1);
  const pendingPickerDefaultRef = useRef<string | null>(null);
  // 收款账户换币种后等待新汇率；rates 为换之前「原币种 → 原支出币种」的汇率。
  const [pendingAccountConversion, setPendingAccountConversion] = useState<{
    from: string;
    to: string;
    rates: Record<string, number>;
  } | null>(null);
  // 初始明细在 createInitialItemsByType 中按 1..N 编号，新增明细从 N+1 起编号。
  const isInitialItem = (itemId: number) =>
    !offsetEntry && itemId <= initialValues.items.length;
  const selectedType: TransactionType = initialValues.type;
  const paymentFields = useTransactionPaymentFields(initialValues.payments);
  const selectedAccountId = paymentFields.primaryAccountId;
  const [selectedMerchantId, setSelectedMerchantId] = useState(
    initialValues.merchantId,
  );
  const [linkMerchantTouched, setLinkMerchantTouched] = useState(false);
  // 按明细记录曾自动带出的字段；空对象表示已确定但从未自动带出。
  const autoLinkedFields = useRef(
    new Map<number, { merchantId?: true; accountId?: true }>(),
  );
  const [itemsByType, setItemsByType] = useState<
    Record<TransactionType, TransactionFormItem[]>
  >(() =>
    createInitialItemsByType(
      initialValues,
      new Map(categoryOptions.map((category) => [category.id, category])),
    ),
  );
  const [isSheetOpen, setIsSheetOpen] = useState(
    !!initialOffsetPicker && !!initialValues.merchantId,
  );
  const [pickerSessionKey, setPickerSessionKey] = useState(0);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [selectedCategoryGroupId, setSelectedCategoryGroupId] = useState("");
  const [pickerCategoryId, setPickerCategoryId] = useState(
    offsetEntry
      ? (categoryOptions.find((c) => c.systemKey === offsetEntry.kind)?.id ??
          "")
      : "",
  );
  const [pickerAmount, setPickerAmount] = useState(
    initialOffsetPicker
      ? getLinkCandidateDefaultAmount(initialOffsetPicker)
      : "",
  );
  const [pickerMode, setPickerMode] = useState<
    "expense" | "income" | "refund" | "reimbursement"
  >(offsetEntry?.kind ?? "expense");
  const [pickerSpecialStatus, setPickerSpecialStatus] =
    useState<TransactionFormItem["specialStatus"]>(null);
  const [pickerRefundCandidate, setPickerRefundCandidate] =
    useState<TransactionRefundCandidate | null>(
      offsetEntry?.kind === "refund" ? initialOffsetPicker : null,
    );
  const [pickerReimbursementCandidate, setPickerReimbursementCandidate] =
    useState<TransactionRefundCandidate | null>(
      offsetEntry?.kind === "reimbursement" ? initialOffsetPicker : null,
    );
  // 新增退款 / 报销时一次多选的第 2 笔以后；第 1 笔仍是 pickerRefundCandidate / pickerReimbursementCandidate（#1591）。
  // 从旧记录「记录报销到账」进入时，预先勾上这笔记录的全部待报销明细。
  const [pickerExtraLinkCandidates, setPickerExtraLinkCandidates] = useState<
    TransactionRefundCandidate[]
  >(
    offsetEntry?.kind === "reimbursement" && initialOffsetPicker
      ? initialOffsetCandidates.slice(1)
      : [],
  );
  const [pickerErrors, setPickerErrors] = useState<TransactionPickerErrors>({});
  const [note, setNote] = useState(initialValues.note);
  const [transactionDate, setTransactionDate] = useState("");
  const [transactionTime, setTransactionTime] = useState("");
  const [timeZoneOffsetMinutes, setTimeZoneOffsetMinutes] = useState("");

  const [waitingOffsetMerchant, setWaitingOffsetMerchant] = useState(
    !!initialOffsetPicker && !initialValues.merchantId,
  );
  const allDisplayItems = [...itemsByType.expense, ...itemsByType.income];

  useEffect(() => {
    const localValue = initialValues.transactionAt
      ? formatDateTimeLocalInputValue(initialValues.transactionAt)
      : getNowDateTimeLocalValue();
    const nextDateTime = splitDateTimeLocalValue(localValue);

    // eslint-disable-next-line react-hooks/set-state-in-effect -- 客户端挂载后同步本地时区时间，避免服务端水合差异。
    setTransactionDate(nextDateTime.date);
    setTransactionTime(nextDateTime.time);
    setTimeZoneOffsetMinutes(String(new Date().getTimezoneOffset()));
  }, [initialValues.transactionAt]);

  const allNormalCategoryOptions = useMemo(
    () =>
      categoryOptions.filter(
        (category) =>
          (!category.systemKey || isExpenseSystemItemKey(category.systemKey)) &&
          (category.type === "expense" || category.type === "income"),
      ),
    [categoryOptions],
  );
  const categoryGroups = useMemo(
    () => buildCategoryPickerGroups(allNormalCategoryOptions),
    [allNormalCategoryOptions],
  );
  const categoryById = useMemo(
    () => new Map(categoryOptions.map((category) => [category.id, category])),
    [categoryOptions],
  );

  const effectiveCategoryGroupId = categoryGroups.some(
    (group) => group.id === selectedCategoryGroupId,
  )
    ? selectedCategoryGroupId
    : (categoryGroups[0]?.id ?? "");
  const selectedCategoryGroup =
    categoryGroups.find((group) => group.id === effectiveCategoryGroupId) ??
    categoryGroups[0];
  const selectedAccount = accountOptions.find(
    (account) => account.id === selectedAccountId,
  );
  const selectedMerchant = merchantOptions.find(
    (merchant) => merchant.id === selectedMerchantId,
  );
  // 编辑原本就没有商家的记录（#1143）时，可以不选商家直接保存；新增记录仍必须选商家。
  const noMerchantAllowed =
    Boolean(initialValues.transactionRecordId) && !initialValues.merchantId;
  const linkRates = useLinkExchangeRates(
    selectedAccount?.currency,
    transactionDate,
    [
      ...allDisplayItems.map(
        (item) =>
          (item.refundCandidate ?? item.reimbursementCandidate)
            ?.accountCurrency ?? "",
      ),
      pickerRefundCandidate?.accountCurrency ?? "",
      pickerReimbursementCandidate?.accountCurrency ?? "",
      ...pickerExtraLinkCandidates.map(
        (candidate) => candidate.accountCurrency,
      ),
    ],
  );
  const incomeCurrency = selectedAccount?.currency;
  const originalAccountCurrency = accountOptions.find(
    (account) => account.id === initialValues.payments[0]?.accountId,
  )?.currency;
  const originalLocalDateTime = initialValues.transactionAt
    ? formatDateTimeLocalInputValue(initialValues.transactionAt)
    : "";
  const originalDateTime = splitDateTimeLocalValue(originalLocalDateTime);
  const recordConversionInputsChanged =
    !!initialValues.transactionRecordId &&
    (incomeCurrency !== originalAccountCurrency ||
      (transactionDate && originalDateTime.date !== transactionDate) ||
      (transactionTime && originalDateTime.time !== transactionTime));
  const pickerTarget = pickerRefundCandidate ?? pickerReimbursementCandidate;
  const pickerLinkRate = pickerTarget
    ? linkRates.getRate(pickerTarget.accountCurrency)
    : null;
  const pickerLinkSelection = pickerTarget
    ? [pickerTarget, ...pickerExtraLinkCandidates]
    : [];
  // 多选时任何一笔跨币种原支出的汇率状态都影响能否确定（#1591）。
  const pickerCrossCurrencyStatuses = pickerLinkSelection
    .filter(
      (candidate) =>
        !!incomeCurrency && candidate.accountCurrency !== incomeCurrency,
    )
    .map((candidate) => linkRates.getStatus(candidate.accountCurrency));
  const pickerRatePending = pickerCrossCurrencyStatuses.includes("loading");
  const pickerRateMissing = pickerCrossCurrencyStatuses.includes("missing");
  const pickerRateFailed = pickerCrossCurrencyStatuses.includes("failed");
  const pickerRateUnavailable = pickerLinkSelection.some(
    (candidate) =>
      !!incomeCurrency &&
      candidate.accountCurrency !== incomeCurrency &&
      !linkRates.getRate(candidate.accountCurrency),
  );

  const convertForTarget = (amount: string, targetCurrency: string) => {
    if (!incomeCurrency || incomeCurrency === targetCurrency) return amount;
    const rate = linkRates.getRate(targetCurrency);
    if (!rate) return "0";
    return amount === "0"
      ? "0"
      : prefillTransferTargetAmount(
          amount,
          incomeCurrency,
          targetCurrency,
          rate.rate,
        ) || "0";
  };
  // 只有编辑已保存的记录时，初始关联才需要从候选剩余中加回；offset entry 是新记录草稿。
  const savedLinkItemsFor = (targetCurrency: string) => {
    if (!initialValues.transactionRecordId || offsetEntry) return [];
    return initialValues.items.map((entry) => ({
      ...entry,
      amount:
        entry.savedLinkAllocation?.targetCurrency === targetCurrency
          ? entry.savedLinkAllocation.convertedAmount
          : entry.amount,
    }));
  };

  // 手动结清判断整张小票保存后的剩余，而非单条收入的顺序分配结果。
  // 已保存的跨币种收入以原换算额加回，不能用本次编辑的新汇率。
  const remainingByTarget = new Map<string, string | null>();
  function getFinalRemaining(target: TransactionRefundCandidate) {
    if (remainingByTarget.has(target.id))
      return remainingByTarget.get(target.id);
    const drafts = allDisplayItems
      .filter(
        (entry) =>
          (entry.refundCandidate ?? entry.reimbursementCandidate)?.id ===
          target.id,
      )
      .map((entry) => {
        const original =
          initialValues.transactionRecordId && !offsetEntry
            ? initialValues.items.find((item) => item.id === entry.persistedId)
            : undefined;
        const saved =
          !recordConversionInputsChanged &&
          original?.amount === entry.amount &&
          (original.refundCandidate ?? original.reimbursementCandidate)?.id ===
            target.id
            ? original.savedLinkAllocation
            : undefined;
        const amount =
          saved?.targetCurrency === target.accountCurrency
            ? saved.convertedAmount
            : incomeCurrency === target.accountCurrency || entry.amount === "0"
              ? entry.amount
              : incomeCurrency && linkRates.getRate(target.accountCurrency)
                ? convertForTarget(entry.amount, target.accountCurrency)
                : null;
        return { ...entry, amount };
      });
    let remaining: string | null = null;
    if (
      drafts.every(
        (entry) =>
          entry.amount !== null && toRefundMinorUnits(entry.amount) !== null,
      )
    ) {
      const adjusted = adjustLinkCandidate(
        target,
        drafts.map((entry) => ({ ...entry, amount: entry.amount ?? "0" })),
        savedLinkItemsFor(target.accountCurrency),
      );
      if (
        hasTransactionItemOffset(
          adjusted.refundedAmount,
          adjusted.reimbursementAmount,
        )
      ) {
        remaining = adjusted.remainingRefundableAmount;
      }
    }
    remainingByTarget.set(target.id, remaining);
    return remaining;
  }

  const itemSummaries: TransactionItemSummary[] = allDisplayItems.map(
    (item, index) => {
      const category = categoryById.get(item.categoryId);
      const target = item.refundCandidate ?? item.reimbursementCandidate;
      if (!target || category?.type !== "income") return { ...item, category };

      const originalIndex = item.persistedId
        ? initialValues.items.findIndex(
            (entry) => entry.id === item.persistedId,
          )
        : -1;
      const original = initialValues.items[originalIndex];
      const linksToTarget = (
        entry: Pick<
          TransactionFormItem,
          "refundCandidate" | "reimbursementCandidate"
        >,
      ) =>
        entry.refundCandidate?.id === target.id ||
        entry.reimbursementCandidate?.id === target.id;
      const earlierItems = allDisplayItems
        .slice(0, index)
        .filter(linksToTarget)
        .map((entry) => ({
          ...entry,
          amount: convertForTarget(entry.amount, target.accountCurrency),
        }));
      const originalEarlierItems = initialValues.items
        .slice(0, Math.max(0, originalIndex))
        .filter(linksToTarget);
      const rawEarlierItems = allDisplayItems
        .slice(0, index)
        .filter(linksToTarget);
      const unchanged =
        !recordConversionInputsChanged &&
        original?.amount === item.amount &&
        linksToTarget(original) &&
        rawEarlierItems.length === originalEarlierItems.length &&
        rawEarlierItems.every(
          (earlier, i) =>
            earlier.persistedId === originalEarlierItems[i]?.id &&
            earlier.amount === originalEarlierItems[i]?.amount,
        );
      const available = unchanged
        ? null
        : adjustLinkCandidate(
            target,
            earlierItems,
            savedLinkItemsFor(target.accountCurrency),
          );
      const remaining =
        available?.remainingRefundableAmount ??
        target.remainingRefundableAmount;
      const crossCurrency =
        !!incomeCurrency && target.accountCurrency !== incomeCurrency;
      const rate = crossCurrency
        ? linkRates.getRate(target.accountCurrency)
        : null;
      const saved =
        crossCurrency && unchanged ? (item.savedLinkAllocation ?? null) : null;
      const linkRateLoading =
        crossCurrency &&
        !saved &&
        linkRates.getStatus(target.accountCurrency) === "loading";
      const calculated =
        crossCurrency && rate && !saved
          ? previewCrossCurrencyLink({
              amount: item.amount,
              incomeCurrency,
              targetCurrency: target.accountCurrency,
              remainingAmount: remaining,
              rate: rate.rate,
            })
          : null;
      const preview = saved
        ? { ...saved, businessNetAmount: original?.businessNetAmount ?? "0" }
        : calculated && rate && incomeCurrency
          ? {
              ...calculated,
              incomeCurrency,
              targetCurrency: target.accountCurrency,
              rate: rate.rate,
              rateDate: rate.rateDate,
            }
          : undefined;

      return {
        ...item,
        category,
        linkPreview: preview,
        linkRateLoading,
        remainingAfterPreviewAmount: getFinalRemaining(target),
        businessNetAmount:
          available === null && original
            ? (original.businessNetAmount ?? original.amount)
            : crossCurrency
              ? preview?.businessNetAmount
              : summarizeRefundAllocationAmounts(item.amount, remaining)
                  ?.netIncomeAmount,
      };
    },
  );
  const multiAccountItemType = getMultiAccountItemType(
    itemSummaries.map(({ category }) => ({
      categoryType: category?.type ?? null,
    })),
  );
  const hasMixedPaymentItems =
    itemsByType.expense.length > 0 && itemsByType.income.length > 0;
  const isIncomePayment =
    (multiAccountItemType ??
      (allDisplayItems.length === 0 ? selectedType : null)) === "income";
  const disabledCategoryType =
    paymentFields.isMultiAccount && multiAccountItemType
      ? multiAccountItemType === "income"
        ? ("expense" as const)
        : ("income" as const)
      : undefined;
  const editingPickerItem = allDisplayItems.find(
    (item) => item.id === editingItemId,
  );
  const pickerModeLocked = Boolean(
    editingPickerItem?.persistedId &&
    ["refund", "reimbursement"].includes(
      categoryById.get(editingPickerItem.categoryId)?.systemKey ?? "",
    ),
  );
  const pickerSpecialStatusLocked = Boolean(
    editingPickerItem?.specialStatusLocked,
  );
  const isDiscountItem = (item: TransactionFormItem) =>
    isDiscountSystemKey(categoryById.get(item.categoryId)?.systemKey);
  // 「优惠抵扣」明细是正数，算支出合计时减去（#835）。
  const expenseTotal = itemsByType.expense.reduce((sum, item) => {
    if (!isValidMoneyText(item.amount, selectedAccount?.currency)) return sum;
    return sum + (isDiscountItem(item) ? -1 : 1) * Number(item.amount);
  }, 0);
  const incomeTotal = itemsByType.income.reduce((sum, item) => {
    if (!isValidMoneyText(item.amount, selectedAccount?.currency)) return sum;
    return sum + Number(item.amount);
  }, 0);
  const paymentReconciliation = reconcileTransactionPayments({
    currency: selectedAccount?.currency,
    itemAmounts: allDisplayItems
      .filter((item) => !isDiscountItem(item))
      .map((item) => item.amount),
    discountAmounts: allDisplayItems
      .filter(isDiscountItem)
      .map((item) => item.amount),
    payments: paymentFields.payments,
  });
  const hasValidItems =
    allDisplayItems.length > 0 &&
    allDisplayItems.every(
      (item) =>
        (templateMode
          ? isValidTemplateFormItem(item, selectedAccount?.currency)
          : isValidTransactionFormItem(item, selectedAccount?.currency)) &&
        !getMissingIncomeLinkKind({
          ...item,
          category: categoryById.get(item.categoryId),
        }),
    ) &&
    !itemSummaries.some(
      (item) =>
        (item.refundCandidate || item.reimbursementCandidate) &&
        item.category?.type === "income" &&
        !!incomeCurrency &&
        (item.refundCandidate ?? item.reimbursementCandidate)
          ?.accountCurrency !== incomeCurrency &&
        !linkRates.getRate(
          (item.refundCandidate ?? item.reimbursementCandidate)
            ?.accountCurrency ?? "",
        ),
    );
  const transactionAtValue = composeTransactionDateTimeLocalValue(
    transactionDate,
    transactionTime,
  );
  const dirtySnapshot = JSON.stringify([
    selectedType,
    selectedMerchantId,
    allDisplayItems.map((item) => [
      item.categoryId,
      item.amount,
      item.note ?? "",
      item.specialStatus,
      item.manuallySettled ?? false,
      item.refundCandidate?.id ?? null,
      item.reimbursementCandidate?.id ?? null,
    ]),
    paymentFields.payments.map((payment) => [
      payment.accountId,
      payment.amount,
    ]),
    note,
    transactionAtValue,
  ]);
  useDirtySnapshot(dirtySnapshot, reportEditDirty, Boolean(transactionAtValue));

  function addItem(
    categoryId: string,
    amount: string,
    specialStatus: TransactionFormItem["specialStatus"],
    refundCandidate: TransactionRefundCandidate | null,
    reimbursementCandidate: TransactionRefundCandidate | null,
  ) {
    const categoryType = categoryById.get(categoryId)?.type ?? selectedType;
    const itemId = nextItemIdRef.current;
    nextItemIdRef.current += 1;
    setItemsByType((current) => ({
      ...current,
      [categoryType]: [
        ...current[categoryType],
        {
          amount,
          businessNetAmount: getNewItemBusinessNetAmount(
            amount,
            specialStatus,
            refundCandidate,
            reimbursementCandidate,
            incomeCurrency,
            linkRates.getRate,
          ),
          businessStatus: getFormItemBusinessStatus(
            specialStatus,
            refundCandidate,
            reimbursementCandidate,
            selectedAccount?.currency,
          ),
          categoryId,
          id: itemId,
          refundCandidate,
          reimbursementCandidate,
          manuallySettled: getDraftManualSettlement(
            current.income,
            refundCandidate ?? reimbursementCandidate,
          ),
          specialStatus,
        },
      ],
    }));
    return itemId;
  }

  function updateItem(
    itemId: number,
    values: Partial<Omit<TransactionFormItem, "id">>,
  ) {
    const mergeValues = (item: TransactionFormItem) => {
      if (item.id !== itemId) return item;
      const nextItem = { ...item, ...values };
      if (values.amount === undefined) return nextItem;
      const categoryType = categoryById.get(nextItem.categoryId)?.type;
      return {
        ...nextItem,
        businessNetAmount: getUpdatedItemBusinessNetAmount(
          nextItem,
          item.amount,
          categoryType,
          incomeCurrency,
          linkRates.getRate,
        ),
      };
    };
    setItemsByType((current) => ({
      expense: current.expense.map(mergeValues),
      income: current.income.map(mergeValues),
    }));
  }

  function replaceItem(
    itemId: number,
    categoryId: string,
    amount: string,
    specialStatus: TransactionFormItem["specialStatus"],
    refundCandidate: TransactionRefundCandidate | null,
    reimbursementCandidate: TransactionRefundCandidate | null,
  ) {
    const categoryType = categoryById.get(categoryId)?.type ?? selectedType;
    const businessStatus = getFormItemBusinessStatus(
      specialStatus,
      refundCandidate,
      reimbursementCandidate,
      selectedAccount?.currency,
    );

    setItemsByType((current) => {
      const inExpense = current.expense.some((item) => item.id === itemId);
      const sourceType: TransactionType = inExpense ? "expense" : "income";

      if (sourceType === categoryType) {
        return {
          ...current,
          [categoryType]: current[categoryType].map((item) =>
            item.id === itemId
              ? withUpdatedItemBusinessNetAmount(
                  {
                    ...item,
                    amount,
                    businessStatus,
                    categoryId,
                    refundCandidate,
                    reimbursementCandidate,
                    manuallySettled:
                      (item.refundCandidate?.id ??
                        item.reimbursementCandidate?.id) ===
                      (refundCandidate?.id ?? reimbursementCandidate?.id)
                        ? item.manuallySettled
                        : getDraftManualSettlement(
                            current.income,
                            refundCandidate ?? reimbursementCandidate,
                          ),
                    specialStatus,
                  },
                  item.amount,
                  categoryType,
                  incomeCurrency,
                  linkRates.getRate,
                )
              : item,
          ),
        };
      }

      const existingItem = current[sourceType].find(
        (item) => item.id === itemId,
      );
      if (!existingItem) return current;

      const moved: Record<TransactionType, TransactionFormItem[]> = {
        expense: current.expense.filter((item) => item.id !== itemId),
        income: current.income.filter((item) => item.id !== itemId),
      };
      moved[categoryType] = [
        ...moved[categoryType],
        withUpdatedItemBusinessNetAmount(
          {
            ...existingItem,
            amount,
            businessStatus,
            categoryId,
            refundCandidate,
            reimbursementCandidate,
            manuallySettled:
              (existingItem.refundCandidate?.id ??
                existingItem.reimbursementCandidate?.id) ===
              (refundCandidate?.id ?? reimbursementCandidate?.id)
                ? existingItem.manuallySettled
                : getDraftManualSettlement(
                    current.income,
                    refundCandidate ?? reimbursementCandidate,
                  ),
            specialStatus,
          },
          existingItem.amount,
          categoryType,
          incomeCurrency,
          linkRates.getRate,
        ),
      ];

      return moved;
    });
  }

  function removeItem(itemId: number) {
    autoLinkedFields.current.delete(itemId);
    setItemsByType((current) => ({
      expense: current.expense.filter((item) => item.id !== itemId),
      income: current.income.filter((item) => item.id !== itemId),
    }));
    if (editingItemId === itemId) {
      setEditingItemId(null);
      setPickerCategoryId("");
      setPickerAmount("");
      setPickerSpecialStatus(null);
      setPickerRefundCandidate(null);
      setPickerReimbursementCandidate(null);
      setPickerExtraLinkCandidates([]);
      setPickerErrors({});
    }
  }

  function openSheet() {
    pendingPickerDefaultRef.current = null;
    setWaitingOffsetMerchant(false);
    setPickerSessionKey((key) => key + 1);
    const { groupId, categoryId } = getDefaultPickerCategory(
      categoryGroups,
      disabledCategoryType,
    );
    setEditingItemId(null);
    setPickerCategoryId(
      offsetEntry
        ? (categoryOptions.find((c) => c.systemKey === offsetEntry.kind)?.id ??
            "")
        : categoryId,
    );
    setPickerMode(
      offsetEntry?.kind ?? categoryById.get(categoryId)?.type ?? "expense",
    );
    setPickerAmount("");
    setPickerSpecialStatus(null);
    setPickerRefundCandidate(null);
    setPickerReimbursementCandidate(null);
    setPickerExtraLinkCandidates([]);
    setPickerErrors({});
    setSelectedCategoryGroupId(groupId);
    setIsSheetOpen(true);
  }

  function openItemSheet(itemId: number) {
    pendingPickerDefaultRef.current = null;
    const item = allDisplayItems.find(
      (currentItem) => currentItem.id === itemId,
    );
    if (!item) return;
    setPickerSessionKey((key) => key + 1);

    const categoryGroup = categoryGroups.find((group) =>
      group.categories.some((category) => category.id === item.categoryId),
    );

    setEditingItemId(itemId);
    setPickerCategoryId(item.categoryId);
    const category = categoryById.get(item.categoryId);
    setPickerMode(
      category?.systemKey === "refund" ||
        category?.systemKey === "reimbursement"
        ? category.systemKey
        : (category?.type ?? "expense"),
    );
    setPickerAmount(item.amount);
    setPickerSpecialStatus(item.specialStatus);
    setPickerRefundCandidate(item.refundCandidate ?? null);
    setPickerReimbursementCandidate(item.reimbursementCandidate ?? null);
    setPickerExtraLinkCandidates([]);
    setPickerErrors({});
    setSelectedCategoryGroupId(
      categoryGroup?.id ?? categoryGroups[0]?.id ?? "",
    );
    setIsSheetOpen(true);
  }

  function closeSheet() {
    pendingPickerDefaultRef.current = null;
    setIsSheetOpen(false);
    setEditingItemId(null);
  }

  /** 选中小分类时清掉与其收支类型不符的附加信息。 */
  function clearPickerExtrasForCategory(categoryId: string) {
    const categoryType = categoryById.get(categoryId)?.type;
    if (categoryType === "income") {
      setPickerSpecialStatus(null);
    } else if (categoryType === "expense") {
      setPickerRefundCandidate(null);
      setPickerReimbursementCandidate(null);
      setPickerExtraLinkCandidates([]);
    }
  }

  /**
   * 切换大分类（#1046）：传入 categoryId 时选中它，否则选中该大分类里
   * 第一个可用的小分类。
   */
  function handlePickerGroupSelect(groupId: string, categoryId?: string) {
    const nextCategoryId =
      categoryId ??
      getFirstEnabledCategoryId(
        categoryGroups.find((group) => group.id === groupId),
        disabledCategoryType,
      );
    setSelectedCategoryGroupId(groupId);
    setPickerCategoryId(nextCategoryId);
    clearPickerExtrasForCategory(nextCategoryId);
    setPickerErrors({});
  }

  function handlePickerCategoryToggle(categoryId: string) {
    setPickerCategoryId((current) =>
      current === categoryId ? "" : categoryId,
    );
    clearPickerExtrasForCategory(categoryId);
    if (pickerErrors.category) {
      setPickerErrors((current) => ({ ...current, category: undefined }));
    }
  }

  function handlePickerModeChange(
    nextMode: "expense" | "income" | "refund" | "reimbursement",
  ) {
    pendingPickerDefaultRef.current = null;
    if (
      pickerModeLocked ||
      (paymentFields.isMultiAccount && nextMode !== "expense") ||
      (disabledCategoryType === "income" && nextMode !== "expense") ||
      (disabledCategoryType === "expense" && nextMode === "expense")
    )
      return;

    const nextSystem = categoryOptions.find(
      (category) => category.systemKey === nextMode,
    );
    const nextGroup = categoryGroups.find(
      (group) => group.categories[0]?.type === nextMode,
    );
    const nextCategoryId =
      nextMode === "refund" || nextMode === "reimbursement"
        ? (nextSystem?.id ?? "")
        : (nextGroup?.categories[0]?.id ?? "");

    setPickerMode(nextMode);
    setPickerCategoryId(nextCategoryId);
    setSelectedCategoryGroupId(nextGroup?.id ?? "");
    setPickerSpecialStatus(null);
    setPickerRefundCandidate(null);
    setPickerReimbursementCandidate(null);
    setPickerExtraLinkCandidates([]);
    setPickerErrors({});
  }

  function handlePickerAdd() {
    const errors: TransactionPickerErrors = {};
    const selectedTarget =
      pickerMode === "refund"
        ? pickerRefundCandidate
        : pickerMode === "reimbursement"
          ? pickerReimbursementCandidate
          : null;
    if (
      (pickerMode === "refund" || pickerMode === "reimbursement") &&
      (!selectedTarget || pickerRateUnavailable)
    ) {
      return false;
    }
    if (!pickerCategoryId) {
      errors.category = transactionFormValidationMessages.categoryRequired;
    }

    if (Object.keys(errors).length > 0) {
      setPickerErrors(errors);
      return false;
    }

    setPickerErrors({});
    let committedItemId = editingItemId;
    // 退款 / 报销选定目标但未输入金额时，确认即保存 0（待定金额）。
    // 一次多选时底部不提供改金额，每笔都按各自剩余未核销金额写入（#1591）。
    const multiLink =
      editingItemId === null &&
      selectedTarget !== null &&
      pickerExtraLinkCandidates.length > 0;
    const amountToSave =
      multiLink && selectedTarget
        ? (getLinkDefaultAmount(selectedTarget) ?? "0")
        : selectedTarget && !pickerAmount.trim()
          ? "0"
          : pickerAmount;
    if (editingItemId === null) {
      const itemId = addItem(
        pickerCategoryId,
        amountToSave,
        pickerSpecialStatus,
        pickerRefundCandidate,
        pickerReimbursementCandidate,
      );
      committedItemId = itemId;
      if (multiLink) {
        for (const candidate of pickerExtraLinkCandidates) {
          addItem(
            pickerCategoryId,
            getLinkDefaultAmount(candidate) ?? "0",
            pickerSpecialStatus,
            pickerMode === "refund" ? candidate : null,
            pickerMode === "reimbursement" ? candidate : null,
          );
        }
      }
      if (pickerMode !== "refund" && pickerMode !== "reimbursement") {
        onPickerItemCommit?.(itemId);
      }
    } else {
      replaceItem(
        editingItemId,
        pickerCategoryId,
        amountToSave,
        pickerSpecialStatus,
        pickerRefundCandidate,
        pickerReimbursementCandidate,
      );
    }
    // 编辑已有明细时，只有金额还空着才通知（打开金额键盘）。
    if (editingItemId !== null && !amountToSave.trim())
      onPickerItemCommit?.(editingItemId);
    // 仅在关联明细确实写入小票后，才自动补全商家与收款账户。
    // 选择器内点选、改选或取消都只改草稿，不影响小票。
    // 编辑成普通明细后，该行不再是最初自动补全商家/账户的来源。
    if (editingItemId !== null && !selectedTarget) {
      autoLinkedFields.current.delete(editingItemId);
    }
    if (selectedTarget && committedItemId !== null) {
      const tracked = autoLinkedFields.current.get(committedItemId) ?? {};
      const firstCommit = !autoLinkedFields.current.has(committedItemId);
      const originalTarget =
        editingPickerItem?.refundCandidate ??
        editingPickerItem?.reimbursementCandidate;
      const retargeted =
        editingItemId !== null &&
        originalTarget != null &&
        originalTarget.id !== selectedTarget.id;
      // 首次新增关联或首次改选初始加载的明细时，保留原有空字段自动补全规则。
      // 新增明细一旦确定，即使没有带出过字段，后续也不能取得跟随资格。
      const canFirstAutoFill =
        firstCommit &&
        (!originalTarget || (isInitialItem(committedItemId) && retargeted));
      const nextMerchantId = selectedTarget.merchantId;
      const nextAccountId = selectedTarget.accountId;
      const canWriteMerchant =
        nextMerchantId &&
        merchantOptions.some((merchant) => merchant.id === nextMerchantId);
      const canWriteAccount =
        nextAccountId &&
        accountOptions.some((account) => account.id === nextAccountId);
      if (
        canWriteMerchant &&
        shouldFollowLinkedField(
          selectedMerchantId,
          tracked.merchantId,
          retargeted,
          canFirstAutoFill,
        )
      ) {
        setSelectedMerchantId(nextMerchantId);
        setLinkMerchantTouched(true);
        tracked.merchantId = true;
      }
      if (
        canWriteAccount &&
        shouldFollowLinkedField(
          selectedAccountId,
          tracked.accountId,
          retargeted,
          canFirstAutoFill,
        )
      ) {
        const primaryPayment = paymentFields.payments[0];
        if (primaryPayment) {
          handlePrimaryAccountChange(primaryPayment.key, nextAccountId);
          tracked.accountId = true;
        }
      }
      autoLinkedFields.current.set(committedItemId, tracked);
    }
    setEditingItemId(null);
    setPickerCategoryId("");
    setPickerAmount("");
    setPickerSpecialStatus(null);
    setPickerRefundCandidate(null);
    setPickerReimbursementCandidate(null);
    setPickerExtraLinkCandidates([]);
    return true;
  }

  function handleMerchantChange(merchantId: string) {
    setSelectedMerchantId(merchantId);
    if (waitingOffsetMerchant && merchantId) {
      setWaitingOffsetMerchant(false);
      setIsSheetOpen(true);
    }
  }

  function handlePaymentAccountChange(key: number, accountId: string) {
    if (key !== paymentFields.payments[0]?.key) {
      paymentFields.changeAccount(key, accountId);
      return;
    }
    handlePrimaryAccountChange(key, accountId);
  }

  function handlePaymentAmountChange(key: number, amount: string) {
    paymentFields.changeAmount(key, amount);
  }

  function addPayment(accountId?: string) {
    if (hasMixedPaymentItems) return false;

    // 首行预填明细合计（没有明细时为 0），新增行为 0。
    paymentFields.addPayment(paymentReconciliation.itemTotal, accountId);
    return true;
  }

  function handleRemovePayment(key: number) {
    paymentFields.removePayment(key, selectedAccount?.currency);
  }

  // 切换账户时已关联的原支出始终保留；币种改变时退款 / 报销金额按新币种当天汇率换算。
  function handlePrimaryAccountChange(key: number, accountId: string) {
    const nextCurrency = accountOptions.find(
      (account) => account.id === accountId,
    )?.currency;
    paymentFields.changeAccount(key, accountId);
    setPendingAccountConversion((current) => {
      // 上一次换算还在等汇率时，沿用最初的币种与汇率，避免叠加取整误差。
      if (current)
        return !nextCurrency || current.from === nextCurrency
          ? null
          : { ...current, to: nextCurrency };
      if (!incomeCurrency || !nextCurrency || incomeCurrency === nextCurrency)
        return null;
      const rates: Record<string, number> = {};
      for (const item of itemsByType.income) {
        const currency = (item.refundCandidate ?? item.reimbursementCandidate)
          ?.accountCurrency;
        const rate = currency ? linkRates.getRate(currency) : null;
        if (currency && rate) rates[currency] = rate.rate;
      }
      // 选择器刚确定的关联明细尚未进入 itemsByType，汇率从选择器取。
      if (pickerTarget && pickerLinkRate)
        rates[pickerTarget.accountCurrency] = pickerLinkRate.rate;
      return { from: incomeCurrency, to: nextCurrency, rates };
    });
  }

  // 新币种的汇率到达后再换算；没有汇率的明细保持原数字。
  useEffect(() => {
    if (
      !pendingAccountConversion ||
      incomeCurrency !== pendingAccountConversion.to ||
      linkRates.isLoading
    )
      return;
    const { from, to, rates } = pendingAccountConversion;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 汇率异步到达后才能换算已填写的关联金额。
    setPendingAccountConversion(null);
    setItemsByType((current) => ({
      ...current,
      income: current.income.map((item) => {
        const targetCurrency = (
          item.refundCandidate ?? item.reimbursementCandidate
        )?.accountCurrency;
        if (!targetCurrency) return item;
        const fromRate = rates[targetCurrency];
        const toRate = linkRates.getRate(targetCurrency)?.rate;
        if (!fromRate || !toRate) return item;
        const amount = convertLinkAmountForAccountCurrency({
          amount: item.amount,
          fromCurrency: from,
          toCurrency: to,
          targetCurrency,
          fromRate,
          toRate,
        });
        return amount ? { ...item, amount } : item;
      }),
    }));
  }, [pendingAccountConversion, incomeCurrency, linkRates]);

  function resolveLinkCandidate(candidate: TransactionRefundCandidate) {
    const targetCurrency = candidate.accountCurrency;
    return adjustLinkCandidate(
      candidate,
      itemsByType.income.map((item) => ({
        ...item,
        amount: convertForTarget(item.amount, targetCurrency),
      })),
      savedLinkItemsFor(targetCurrency),
      editingItemId,
    );
  }

  // 选择原支出时请求尚未完成，汇率返回后再预填；用户手动输入即取消该回填。
  useEffect(() => {
    if (
      !pickerTarget ||
      pendingPickerDefaultRef.current !== pickerTarget.id ||
      !incomeCurrency ||
      pickerTarget.accountCurrency === incomeCurrency ||
      !pickerLinkRate
    )
      return;
    const remaining = getLinkCandidateDefaultAmount(
      resolveLinkCandidate(pickerTarget),
    );
    const amount = divideAmountByExchangeRate(
      remaining,
      pickerTarget.accountCurrency,
      incomeCurrency,
      pickerLinkRate.rate,
    );
    if (!amount) return;
    pendingPickerDefaultRef.current = null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 汇率异步到达后只补充尚未被用户修改的金额。
    setPickerAmount(amount);
  }, [
    pickerTarget,
    pickerLinkRate,
    incomeCurrency,
    itemsByType.income,
    initialValues.items,
    editingItemId,
    resolveLinkCandidate,
  ]);

  /** 原支出剩余未核销金额换算成收款币种；跨币种且汇率未到时返回 null。 */
  function getLinkDefaultAmount(candidate: TransactionRefundCandidate) {
    const remaining = getLinkCandidateDefaultAmount(
      resolveLinkCandidate(candidate),
    );
    if (!incomeCurrency || candidate.accountCurrency === incomeCurrency)
      return remaining;
    const rate = linkRates.getRate(candidate.accountCurrency);
    return rate
      ? divideAmountByExchangeRate(
          remaining,
          candidate.accountCurrency,
          incomeCurrency,
          rate.rate,
        )
      : null;
  }

  function selectLinkCandidate(
    kind: TransactionLinkKind,
    candidate: TransactionRefundCandidate | null,
  ) {
    if (kind === "refund") {
      setPickerRefundCandidate(candidate);
      if (candidate) setPickerReimbursementCandidate(null);
    } else {
      setPickerReimbursementCandidate(candidate);
      if (candidate) setPickerRefundCandidate(null);
    }
    pendingPickerDefaultRef.current = null;
    if (candidate && pickerMode === kind) {
      const amount = getLinkDefaultAmount(candidate);
      if (amount === null) pendingPickerDefaultRef.current = candidate.id;
      setPickerAmount(amount ?? "");
    }
  }

  /** 新增退款 / 报销时勾选或取消一笔原支出；编辑已有明细时仍是单选。 */
  function toggleLinkCandidate(
    kind: TransactionLinkKind,
    candidate: TransactionRefundCandidate,
  ) {
    const next = toggleLinkSelection(pickerLinkSelection, candidate);
    if (next[0]?.id !== pickerLinkSelection[0]?.id)
      selectLinkCandidate(kind, next[0] ?? null);
    setPickerExtraLinkCandidates(next.slice(1));
  }

  // 付款账户的提交前校验与 Service 共用 validateTransactionPayments。
  function getAccountFieldError() {
    if (paymentFields.payments.some((payment) => !payment.accountId)) {
      return transactionFormValidationMessages.accountRequired;
    }
    if (!hasValidItems) return null;
    const validation = validateTransactionPayments({
      accountOptions,
      items: allDisplayItems.map((item) => ({
        amount: item.amount,
        categoryType: getNormalCategoryType(
          categoryById.get(item.categoryId)?.type,
        ),
        isDiscount: isDiscountSystemKey(
          categoryById.get(item.categoryId)?.systemKey,
        ),
      })),
      payments: paymentFields.submittedPayments,
    });
    return validation.ok
      ? null
      : transactionPaymentValidationErrorMessages[validation.error];
  }

  function handleNoteChange(
    event?: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    if (event) setNote(event.target.value);
  }

  function handleDateChange(date: string) {
    setTransactionDate(date);
  }

  function handleTimeChange(time: string) {
    setTransactionTime(time);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (
      !transactionAtValue ||
      (!selectedMerchantId && !noMerchantAllowed) ||
      !hasValidItems ||
      getAccountFieldError()
    ) {
      cancelDefaultEvent(event);
    }
  }

  const linkAffectedItems = [...initialValues.items, ...itemsByType.income];
  const lockedLinkAmounts = new Map<string, string>();
  for (const item of itemsByType.income) {
    if (item.id === editingItemId) continue;
    const candidate = item.refundCandidate ?? item.reimbursementCandidate;
    if (!candidate) continue;
    const existing =
      toRefundMinorUnits(lockedLinkAmounts.get(candidate.id) ?? "0") ??
      BigInt(0);
    const amount = toRefundMinorUnits(item.amount) ?? BigInt(0);
    lockedLinkAmounts.set(
      candidate.id,
      formatRefundMinorUnits(existing + amount),
    );
  }
  return {
    note,
    addItem,
    accountFieldError: getAccountFieldError(),
    allNormalCategoryOptions,
    categoryGroups,
    closeSheet,
    editingItemId,
    addPayment,
    handleDateChange,
    handleMerchantChange,
    handleNoteChange,
    handlePickerAdd,
    handlePickerCategoryToggle,
    handlePickerGroupSelect,
    handlePickerModeChange,
    handlePaymentAccountChange,
    handlePaymentAmountChange,
    handleRemovePayment,
    handleSubmit,
    handleTimeChange,
    isMultiAccount: paymentFields.isMultiAccount,
    disabledCategoryType,
    hasMixedPaymentItems,
    isIncomePayment,
    isSheetOpen,
    linkMerchantTouched,
    itemSummaries,
    openItemSheet,
    openSheet,
    paymentReconciliation,
    payments: paymentFields.payments,
    pickerAmount,
    pickerMode,
    pickerModeLocked,
    pickerSessionKey,
    pickerCategoryId,
    pickerErrors,
    pickerRefundCandidate,
    pickerReimbursementCandidate,
    pickerLinkRate,
    pickerRatePending,
    pickerRateMissing,
    pickerRateFailed,
    pickerRateUnavailable,
    pickerLinkSelectionTotal: sumLinkAmounts(
      pickerLinkSelection.map(getLinkDefaultAmount),
    ),
    pickerLinkSelection,
    toggleLinkCandidate,
    retryLinkRate: linkRates.retry,
    linkAffectedCandidates: collectLinkAffectedCandidates(
      linkAffectedItems,
      "refund",
    ),
    linkAffectedReimbursementCandidates: collectLinkAffectedCandidates(
      linkAffectedItems,
      "reimbursement",
    ),
    resolveLinkCandidate,
    lockedLinkAmounts,
    pickerSpecialStatus,
    pickerSpecialStatusLocked,
    removeItem,
    expenseTotal,
    incomeTotal,
    selectedAccount,
    selectedCategoryGroup,
    noMerchantAllowed,
    selectedMerchant,
    selectedMerchantId,
    selectedType,
    setPickerAmount: (value: string) => {
      pendingPickerDefaultRef.current = null;
      setPickerAmount(value);
    },
    setPickerSpecialStatus,
    setPickerRefundCandidate: (candidate: TransactionRefundCandidate | null) =>
      selectLinkCandidate("refund", candidate),
    setPickerReimbursementCandidate: (
      candidate: TransactionRefundCandidate | null,
    ) => selectLinkCandidate("reimbursement", candidate),
    timeZoneOffsetMinutes,
    transactionAtValue,
    transactionDate,
    transactionTime,
    updateItem,
    setManuallySettled: (itemId: number, value: boolean) => {
      if (itemsByType.expense.some((entry) => entry.id === itemId)) {
        // 原支出明细的结清标记属于明细自身，保存时随关联编辑写入。
        setItemsByType((current) => ({
          ...current,
          expense: current.expense.map((entry) =>
            entry.id === itemId ? { ...entry, manuallySettled: value } : entry,
          ),
        }));
        return;
      }
      const item = allDisplayItems.find((entry) => entry.id === itemId);
      const targetId = (item?.refundCandidate ?? item?.reimbursementCandidate)
        ?.id;
      if (!targetId) return;
      setItemsByType((current) => ({
        ...current,
        income: current.income.map((entry) =>
          (entry.refundCandidate ?? entry.reimbursementCandidate)?.id ===
          targetId
            ? { ...entry, manuallySettled: value }
            : entry,
        ),
      }));
    },
  };
}

function getDraftManualSettlement(
  items: readonly TransactionFormItem[],
  target: TransactionRefundCandidate | null,
) {
  if (!target) return false;
  return (
    items.find(
      (entry) =>
        (entry.refundCandidate ?? entry.reimbursementCandidate)?.id ===
        target.id,
    )?.manuallySettled ??
    target.manuallySettled ??
    false
  );
}

function createInitialItemsByType(
  initialValues: TransactionFormInitialValues,
  categoryById: Map<string, TransactionCategoryOption>,
): Record<TransactionType, TransactionFormItem[]> {
  const result: Record<TransactionType, TransactionFormItem[]> = {
    expense: [],
    income: [],
  };

  initialValues.items.forEach((item, index) => {
    const categoryType =
      categoryById.get(item.categoryId)?.type ?? initialValues.type;
    result[categoryType].push({
      ...item,
      id: index + 1,
      persistedId: item.id,
      manuallySettled:
        item.manuallySettled ??
        item.refundCandidate?.manuallySettled ??
        item.reimbursementCandidate?.manuallySettled ??
        false,
      ...(categoryType === "expense"
        ? { savedManuallySettled: item.manuallySettled === true }
        : {}),
      specialStatusLocked: Boolean(item.specialStatus),
    });
  });

  return result;
}

/** 报销只展示本来有报销关联的草稿候选，避免把其他退款候选误加进报销列表。 */
function collectLinkAffectedCandidates(
  items: readonly {
    refundCandidate?: TransactionRefundCandidate | null;
    reimbursementCandidate?: TransactionRefundCandidate | null;
  }[],
  kind: TransactionLinkKind,
) {
  const unique = new Map<string, TransactionRefundCandidate>();
  for (const item of items) {
    const candidates =
      kind === "refund"
        ? [item.refundCandidate, item.reimbursementCandidate]
        : [item.reimbursementCandidate];
    for (const candidate of candidates) {
      if (candidate) unique.set(candidate.id, candidate);
    }
  }
  return [...unique.values()];
}

function getFormItemBusinessStatus(
  specialStatus: TransactionFormItem["specialStatus"],
  refundCandidate: TransactionRefundCandidate | null,
  reimbursementCandidate: TransactionRefundCandidate | null,
  currency?: string,
): TransactionBusinessStatus | null {
  return resolveTransactionBusinessStatus({
    currency,
    isRefundIncome: Boolean(refundCandidate),
    isReimbursementIncome: Boolean(reimbursementCandidate),
    specialStatus,
  });
}

function getNormalCategoryType(type: TransactionType | string | undefined) {
  return type === "expense" || type === "income" ? type : null;
}

function cancelDefaultEvent(event: { preventDefault(): void }) {
  event.preventDefault();
}

function getNewItemBusinessNetAmount(
  amount: string,
  specialStatus: TransactionFormItem["specialStatus"],
  refundCandidate: TransactionRefundCandidate | null,
  reimbursementCandidate: TransactionRefundCandidate | null,
  incomeCurrency?: string,
  getRate?: (targetCurrency: string) => LinkExchangeRate | null,
) {
  if (specialStatus === "reimbursed") return "0";
  const candidate = reimbursementCandidate ?? refundCandidate;
  if (
    candidate &&
    incomeCurrency &&
    candidate.accountCurrency !== incomeCurrency
  ) {
    const rate = getRate?.(candidate.accountCurrency);
    return rate
      ? previewCrossCurrencyLink({
          amount,
          incomeCurrency,
          targetCurrency: candidate.accountCurrency,
          remainingAmount: candidate.remainingRefundableAmount,
          rate: rate.rate,
        })?.businessNetAmount
      : undefined;
  }
  if (reimbursementCandidate) {
    return summarizeReimbursementAllocationAmounts(
      amount,
      reimbursementCandidate.remainingRefundableAmount,
    )?.netIncomeAmount;
  }
  if (!refundCandidate) return undefined;

  return summarizeRefundAllocationAmounts(
    amount,
    refundCandidate.remainingRefundableAmount,
  )?.netIncomeAmount;
}

function getUpdatedItemBusinessNetAmount(
  item: TransactionFormItem,
  previousAmount: string,
  categoryType?: TransactionType,
  incomeCurrency?: string,
  getRate?: (targetCurrency: string) => LinkExchangeRate | null,
) {
  if (categoryType === "income") {
    return getNewItemBusinessNetAmount(
      item.amount,
      item.specialStatus,
      item.refundCandidate ?? null,
      item.reimbursementCandidate ?? null,
      incomeCurrency,
      getRate,
    );
  }
  const amountUnits = toRefundMinorUnits(item.amount);
  const refundedUnits =
    toRefundMinorUnits(item.refundedAmount ?? "0") ?? BigInt(0);
  const reimbursedUnits =
    toRefundMinorUnits(item.reimbursementAmount ?? "0") ?? BigInt(0);
  if (amountUnits !== null && refundedUnits + reimbursedUnits > BigInt(0)) {
    const remaining = amountUnits - refundedUnits - reimbursedUnits;
    return formatRefundMinorUnits(
      remaining > BigInt(0) ? remaining : BigInt(0),
    );
  }
  const previousAmountUnits = toRefundMinorUnits(previousAmount);
  const businessNetAmountUnits =
    item.businessNetAmount === undefined
      ? null
      : toSignedBusinessNetMinorUnits(item.businessNetAmount);
  if (
    amountUnits === null ||
    previousAmountUnits === null ||
    businessNetAmountUnits === null ||
    businessNetAmountUnits === previousAmountUnits
  ) {
    return undefined;
  }

  const remaining = businessNetAmountUnits + amountUnits - previousAmountUnits;
  return formatRefundMinorUnits(remaining > BigInt(0) ? remaining : BigInt(0));
}

function withUpdatedItemBusinessNetAmount(
  item: TransactionFormItem,
  previousAmount: string,
  categoryType?: TransactionType,
  incomeCurrency?: string,
  getRate?: (targetCurrency: string) => LinkExchangeRate | null,
) {
  return {
    ...item,
    businessNetAmount: getUpdatedItemBusinessNetAmount(
      item,
      previousAmount,
      categoryType,
      incomeCurrency,
      getRate,
    ),
  };
}
