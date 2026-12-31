import type {
  AccountOptionDbRow,
  AppUserSummaryDbRow,
  CategorySummaryDbRow,
  MerchantSummaryDbRow,
  TransactionItemDbRow,
  TransactionPaymentDbRow,
  TransactionRecordDbRow,
} from "internal/db-types";
import type { TransactionFilters } from "internal/transaction/entity/transactionGrouping";
import type { TransactionListItem } from "internal/transaction/service/read/transactionReadModels";
import {
  calculateTransactionRecordDisplayAmount,
  getTransactionRecordCategoryType,
} from "internal/transaction/util/transactionAmountHelpers";
import { resolveTransactionBusinessStatus } from "internal/transaction/entity/transactionSpecialStatus";
import {
  calculateRemainingOffsetMinorUnits,
  formatRefundMinorUnits,
} from "internal/transaction/util/refundAllocation";
import { transactionFallbackLabels } from "internal/transaction/util/transactionFallbackLabels";
import { formatTransferAccountName } from "utils/transactions";
import {
  resolveAccountScope,
  type HolderIdsByAccountId,
} from "internal/transaction/util/grouping/accountScope";
import {
  getSharedPaymentAmounts,
  resolveContributionItems,
  resolveRecordAmountSource,
  resolveRecordLevelContribution,
  type TransactionListGroupContext,
} from "internal/transaction/util/grouping/recordContribution";
import type { ThemeColorKey } from "theme/themeColorTokens";
import { transactionSharedPaymentMessages } from "utils/transactionMessages";
import { hasBusinessNetAmountOffset } from "utils/transactions";
import { convertLedgerAmount } from "utils/exchangeRate";

export function buildTransactionListItem({
  accountById,
  accountColorById,
  categoryById,
  fallbackCurrency,
  filters,
  group,
  holderIdsByAccountId,
  ledgerId,
  merchantById,
  payments,
  record,
  recorderById,
  recordItems,
  showRecorder = true,
}: {
  accountById: Map<string, AccountOptionDbRow>;
  accountColorById?: Map<string, ThemeColorKey>;
  categoryById: Map<string, CategorySummaryDbRow>;
  fallbackCurrency: string;
  /** 已规范化的筛选条件；`recordItems` 为按它命中的明细。 */
  filters: TransactionFilters;
  /** 行所在的分组；组内行金额与组合计同口径。 */
  group?: TransactionListGroupContext;
  holderIdsByAccountId: HolderIdsByAccountId;
  ledgerId?: string;
  merchantById: Map<string, MerchantSummaryDbRow>;
  /** 普通记录的付款明细（按 sort_order）。 */
  payments: TransactionPaymentDbRow[];
  record: TransactionRecordDbRow;
  recorderById?: Map<string, AppUserSummaryDbRow>;
  recordItems: TransactionItemDbRow[];
  showRecorder?: boolean;
}): TransactionListItem {
  const recorder =
    record.created_by && recorderById
      ? recorderById.get(record.created_by)
      : undefined;

  if (record.type === "balance_adjustment") {
    const item = recordItems[0];
    const account = item?.account_id
      ? accountById.get(item.account_id)
      : undefined;
    return {
      account_color: item?.account_id
        ? (accountColorById?.get(item.account_id) ?? null)
        : null,
      account_currency: account?.currency ?? fallbackCurrency,
      account_name: account?.name ?? transactionFallbackLabels.account,
      account_type: account?.type ?? null,
      amount: item?.balance_delta ?? "0",
      converted_amount: "0",
      categoryItems: [],
      created_at: record.created_at,
      id: record.id,
      merchant_icon_url: null,
      merchant_name: null,
      note: record.note,
      recorder_name: recorder?.display_name ?? null,
      show_recorder: true,
      transaction_at: record.transaction_at,
      type: "balance_adjustment",
    };
  }

  if (record.type === "transfer") {
    return buildTransferListItem({
      accountById,
      accountColorById,
      fallbackCurrency,
      record,
      recorder,
      recordItems,
      showRecorder,
      filters,
      group,
      holderIdsByAccountId,
    });
  }

  const firstItem = recordItems[0];
  const firstPayment = payments[0];
  const account = firstPayment
    ? accountById.get(firstPayment.account_id)
    : undefined;
  const accountName = account?.name ?? transactionFallbackLabels.account;
  const merchant = record.merchant_id
    ? merchantById.get(record.merchant_id)
    : undefined;
  const paymentScope = { filters, group, holderIdsByAccountId, payments };
  const contributionItems = resolveContributionItems({
    ...paymentScope,
    categoryById,
    matchedItems: recordItems,
  });
  const originalAmount = calculateTransactionRecordDisplayAmount(
    contributionItems,
    categoryById,
  );
  const displayAmount = resolveRecordLevelContribution({
    ...paymentScope,
    categoryById,
    matchedItems: recordItems,
  });
  const sharedPaymentAmounts = getSharedPaymentAmounts(paymentScope);
  const displayType = getTransactionRecordCategoryType(
    recordItems,
    categoryById,
  );
  // 主金额为账户集合的实际收付（不扣退款 / 报销）时，「原金额」没有对应的含义，不显示。
  const hasBusinessNetOffset =
    resolveRecordAmountSource(paymentScope) !== "movement" &&
    contributionItems.some((item) =>
      hasBusinessNetAmountOffset(item.amount, item.business_net_amount),
    );

  const categoryItems = recordItems.flatMap((item) => {
    if (item.category_id === null) return [];

    const category = categoryById.get(item.category_id);
    const parent = category?.parent_id
      ? categoryById.get(category.parent_id)
      : undefined;
    const currency = account?.currency ?? fallbackCurrency;
    const businessStatus = resolveTransactionBusinessStatus({
      currency,
      isRefundIncome: item.is_refund_income,
      isReimbursementIncome: item.is_reimbursement_income,
      isSettled: item.is_settled === true,
      refundedAmount: item.refunded_amount,
      reimbursementAmount: item.reimbursement_amount,
      surplusAmount:
        item.is_refund_income || item.is_reimbursement_income
          ? item.business_net_amount
          : undefined,
      specialStatus: item.special_status ?? null,
    });

    return [
      {
        amount: item.amount,
        ...(hasBusinessNetAmountOffset(item.amount, item.business_net_amount)
          ? { businessNetAmount: item.business_net_amount }
          : {}),
        ...(businessStatus ? { businessStatus } : {}),
        categoryIconName: category?.icon_name ?? null,
        categoryName: category?.name ?? "",
        categoryType: category?.type,
        parentCategoryName: parent?.name ?? null,
        ...(item.note?.trim() ? { note: item.note } : {}),
        ...(item.id
          ? {
              id: item.id,
              manuallySettled: item.manually_settled === true,
              isSettled: item.is_settled === true,
              refundedAmount: item.refunded_amount ?? "0",
              remainingRefundableAmount: getRemainingRefundableAmount(item),
            }
          : {}),
      },
    ];
  });

  return {
    account_color: firstPayment
      ? (accountColorById?.get(firstPayment.account_id) ?? null)
      : null,
    account_currency: account?.currency ?? fallbackCurrency,
    account_id: firstPayment?.account_id,
    account_name:
      payments.length > 1
        ? transactionSharedPaymentMessages.multipleAccounts(
            accountName,
            payments.length,
          )
        : accountName,
    account_type: account?.type ?? null,
    amount: String(Math.abs(displayAmount)),
    converted_amount: (() => {
      const converted = convertLedgerAmount(displayAmount, record.ledger_rate);
      return converted === null ? null : String(Math.abs(converted));
    })(),
    ...(hasBusinessNetOffset
      ? {
          originalAmount: String(Math.abs(originalAmount)),
          originalType:
            originalAmount > 0
              ? "income"
              : originalAmount < 0
                ? "expense"
                : displayType,
        }
      : {}),
    categoryItems,
    created_at: record.created_at,
    id: record.id,
    merchant_icon_url: merchant?.icon_url ?? null,
    attachmentCount: record.attachment_count ?? 0,
    ...((record.attachment_count ?? 0) > 0 && ledgerId
      ? { attachmentLedgerId: ledgerId }
      : {}),
    merchant_id: record.merchant_id,
    merchant_name: merchant?.name ?? null,
    note: record.note ?? firstItem?.note ?? null,
    record_note: record.note,
    ...(sharedPaymentAmounts
      ? { record_total_amount: String(sharedPaymentAmounts.recordTotalAmount) }
      : {}),
    recorder_color: recorder?.display_color ?? null,
    recorder_name: recorder?.display_name ?? null,
    show_recorder: showRecorder,
    transaction_at: record.transaction_at,
    type: displayType,
  };
}

function getRemainingRefundableAmount(item: TransactionItemDbRow) {
  if (
    item.remaining_offset_amount !== undefined &&
    item.remaining_offset_amount !== null
  ) {
    return item.remaining_offset_amount;
  }
  const remainingUnits = calculateRemainingOffsetMinorUnits(
    item.amount,
    item.refunded_amount ?? "0",
    item.reimbursement_amount ?? "0",
  );
  return formatRefundMinorUnits(remainingUnits ?? BigInt(0));
}

function buildTransferListItem({
  accountById,
  accountColorById,
  fallbackCurrency,
  record,
  recorder,
  recordItems,
  showRecorder,
  filters,
  group,
  holderIdsByAccountId,
}: {
  accountById: Map<string, AccountOptionDbRow>;
  accountColorById?: Map<string, ThemeColorKey>;
  fallbackCurrency: string;
  record: TransactionRecordDbRow;
  recorder: AppUserSummaryDbRow | undefined;
  recordItems: TransactionItemDbRow[];
  showRecorder: boolean;
  filters: TransactionFilters;
  group?: TransactionListGroupContext;
  holderIdsByAccountId: HolderIdsByAccountId;
}): TransactionListItem {
  const feeItem = recordItems.find((item) => item.category_id !== null);
  const fromItem = recordItems.find(
    (item) =>
      item.category_id === null && Number(item.balance_delta ?? "0") < 0,
  );
  const toItem = recordItems.find(
    (item) => Number(item.balance_delta ?? "0") > 0,
  );
  const fallbackItem = recordItems[0];
  const accountScope = resolveAccountScope({
    filters,
    group,
    holderIdsByAccountId,
  });
  const feeInScope =
    feeItem &&
    (!accountScope ||
      (feeItem.account_id !== null && accountScope(feeItem.account_id)));
  const feeDelta = feeInScope ? -Number(feeItem.amount) : 0;
  const convertedFee = !feeInScope
    ? 0
    : group?.groupBy === "account"
      ? feeDelta
      : convertLedgerAmount(feeDelta, record.ledger_rate);

  const fromAccount = fromItem?.account_id
    ? accountById.get(fromItem.account_id)
    : undefined;
  const toAccount = toItem?.account_id
    ? accountById.get(toItem.account_id)
    : undefined;
  const fallbackAccount = fallbackItem?.account_id
    ? accountById.get(fallbackItem.account_id)
    : undefined;

  const fromName = fromAccount?.name ?? transactionFallbackLabels.account;
  const toName = toAccount?.name ?? transactionFallbackLabels.account;
  const accountName =
    fromAccount || toAccount
      ? formatTransferAccountName(fromName, toName)
      : transactionFallbackLabels.account;
  const accountColor = getTransferAccountColor({
    accountColorById,
    fallbackItem,
    fromItem,
    toItem,
  });

  const currency =
    fromAccount?.currency ??
    toAccount?.currency ??
    fallbackAccount?.currency ??
    fallbackCurrency;

  const amount = fromItem?.amount ?? fallbackItem?.amount ?? "0";
  const transferTargetCurrency = toAccount?.currency;
  const transferTargetAmount =
    transferTargetCurrency && transferTargetCurrency !== currency
      ? toItem?.amount
      : undefined;

  return {
    account_color: accountColor,
    account_currency: currency,
    account_name: accountName,
    amount,
    converted_amount: convertedFee === null ? null : String(convertedFee),
    categoryItems: [],
    created_at: record.created_at,
    id: record.id,
    merchant_icon_url: null,
    merchant_name: null,
    note: record.note ?? null,
    recorder_color: recorder?.display_color ?? null,
    recorder_name: recorder?.display_name ?? null,
    show_recorder: showRecorder,
    transaction_at: record.transaction_at,
    ...(transferTargetAmount && transferTargetCurrency
      ? { transferTargetAmount, transferTargetCurrency }
      : {}),
    ...(feeItem ? { transferFeeAmount: feeItem.amount } : {}),
    type: "transfer",
  };
}

function getTransferAccountColor({
  accountColorById,
  fallbackItem,
  fromItem,
  toItem,
}: {
  accountColorById?: Map<string, ThemeColorKey>;
  fallbackItem: TransactionItemDbRow | undefined;
  fromItem: TransactionItemDbRow | undefined;
  toItem: TransactionItemDbRow | undefined;
}) {
  const fromColor = fromItem?.account_id
    ? accountColorById?.get(fromItem.account_id)
    : undefined;
  const toColor = toItem?.account_id
    ? accountColorById?.get(toItem.account_id)
    : undefined;

  if (fromItem && toItem) {
    return fromColor && fromColor === toColor ? fromColor : null;
  }

  return (
    fromColor ??
    toColor ??
    (fallbackItem?.account_id
      ? (accountColorById?.get(fallbackItem.account_id) ?? null)
      : null)
  );
}
