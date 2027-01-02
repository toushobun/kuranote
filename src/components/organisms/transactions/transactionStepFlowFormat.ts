import { translate } from "i18n/translate";
import { getLinkedIncomeDisplayAmounts } from "./transactionLinkedIncomeDisplay";
import type { TransactionItemSummary } from "organisms/transactions/TransactionForm/TransactionForm.types";
import type {
  TransactionCategoryOption,
  TransactionType,
} from "types/transactions";
import { getCurrencySymbol } from "utils/currency";
import { getAmountDecimalPlaces } from "utils/transactionAmountInput";
import { formatUnsignedCurrencyAmount } from "utils/transactions";
import {
  negateAmountText,
  sumAmountTexts,
  sumTransactionItemBusinessTotals,
} from "organisms/transactions/TransactionForm/TransactionForm.utils";
import { isDiscountSystemKey } from "utils/categorySystemKeys";
import { getIntlLocale } from "i18n/translate";

const plainAmountPattern = /^\d+(\.\d+)?$/;

function countDecimals(amount: string) {
  return amount.split(".")[1]?.length ?? 0;
}

/** 不带正负号的「符号 + 金额」；换币种后小数位超出时按原值显示，不按新币种四舍五入。 */
export function formatStepCurrencyAmount(amount: string, currency: string) {
  const decimals = countDecimals(amount);
  if (decimals <= getAmountDecimalPlaces(currency))
    return formatUnsignedCurrencyAmount(amount, currency);
  return `${getCurrencySymbol(currency)}${new Intl.NumberFormat(
    getIntlLocale(),
    {
      maximumFractionDigits: decimals,
    },
  ).format(Math.abs(Number(amount)))}`;
}

type ReceiptTotalItem = Pick<
  TransactionItemSummary,
  | "amount"
  | "businessNetAmount"
  | "category"
  | "refundedAmount"
  | "reimbursementAmount"
  | "businessStatus"
  | "refundCandidate"
  | "reimbursementCandidate"
  | "linkRateLoading"
>;

/**
 * 小票合计：支出 / 收入按原金额（换币种后小数位超出的金额也按原值计入，合计不会显示成 ¥0），
 * 净额按业务金额（扣除被其他记录退款 / 报销核销的部分），已退款 / 已报销取支出明细的核销金额。
 */
export function summarizeStepReceiptTotals(items: readonly ReceiptTotalItem[]) {
  const typed = items.map((item) => ({
    ...item,
    discount: isDiscountSystemKey(item.category?.systemKey),
    type: item.category?.type === "income" ? "income" : "expense",
  })) satisfies { type: TransactionType }[];
  const filled = typed.filter((item) =>
    plainAmountPattern.test(item.amount.trim()),
  );
  const expenses = filled.filter(
    (item) => item.type === "expense" && !item.discount,
  );
  const discounts = filled.filter((item) => item.discount);
  const incomes = filled.filter((item) => item.type === "income");
  const linked = incomes.map((item) => ({
    ...getLinkedIncomeDisplayAmounts(item),
    amount: item.amount,
  }));
  const linkedRefundTotal = sumAmountTexts(
    linked.filter((item) => item.kind === "refund").map((item) => item.amount),
  );
  const linkedReimbursementTotal = sumAmountTexts(
    linked
      .filter((item) => item.kind === "reimbursement")
      .map((item) => item.amount),
  );
  return {
    linkedRefundTotal,
    linkedReimbursementTotal,
    linkedOffsetTotal: sumAmountTexts(
      linked.map((item) => String(item.offsetAmount)),
    ),
    linkedSurplusTotal: sumAmountTexts(
      linked.map((item) => String(item.surplusAmount)),
    ),
    // 支出合计 = 商品原价合计 − 优惠抵扣（#835）。
    expenseTotal: sumAmountTexts([
      ...expenses.map((item) => item.amount),
      ...discounts.map((item) => negateAmountText(item.amount)),
    ]),
    grossExpenseTotal: sumAmountTexts(expenses.map((item) => item.amount)),
    discountTotal: sumAmountTexts(discounts.map((item) => item.amount)),
    incomeTotal: sumAmountTexts(incomes.map((item) => item.amount)),
    ...sumTransactionItemBusinessTotals(typed),
    refundedTotal: sumAmountTexts(expenses.map((item) => item.refundedAmount)),
    reimbursedTotal: sumAmountTexts(
      expenses.map((item) => item.reimbursementAmount),
    ),
  };
}

/** 分步流程中明细的品名：「大分类 · 小分类」，未选分类时显示提示。 */
export function formatStepItemCategory(category?: TransactionCategoryOption) {
  return category
    ? [category.parentName, category.name].filter(Boolean).join(" · ")
    : translate("transactionStepFlow.flow.missingCategory");
}

/** 分步流程中明细的金额：收入带「+ 」，未填写时显示「待输入」。 */
export function formatStepItemAmount(
  item: Pick<TransactionItemSummary, "amount" | "category">,
  currency: string,
) {
  if (!item.amount.trim())
    return translate("transactionStepFlow.flow.pendingAmount");
  if (isDiscountSystemKey(item.category?.systemKey))
    return `− ${formatStepCurrencyAmount(item.amount, currency)}`;
  return `${item.category?.type === "income" ? "+ " : ""}${formatStepCurrencyAmount(item.amount, currency)}`;
}

/** 分步流程的合计：支出减收入，收入多于支出时带「+ 」。 */
export function formatStepNetTotal(
  expenseTotal: number,
  incomeTotal: number,
  currency: string,
) {
  const decimals = Math.max(
    countDecimals(String(expenseTotal)),
    countDecimals(String(incomeTotal)),
  );
  return `${incomeTotal > expenseTotal ? "+ " : ""}${formatStepCurrencyAmount(Math.abs(expenseTotal - incomeTotal).toFixed(decimals), currency)}`;
}
