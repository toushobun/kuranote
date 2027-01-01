import { isRootExpenseSystemKey } from "utils/categorySystemKeys";
import type {
  TransactionCategoryOption,
  TransactionType,
} from "types/transactions";
import { isValidMoneyText as isValidTransactionAmountText } from "utils/transactionAmountInput";
import { hasBusinessNetAmountOffset } from "utils/transactions";

import type {
  TransactionFormItem,
  TransactionItemSummary,
  CategoryPickerGroup,
} from "./TransactionForm.types";

export { getCurrencySymbol } from "utils/currency";

const signedAmountPattern = /^-?\d+(\.\d+)?$/;

/** 金额文本求和：跳过空值和非数字，按其中最多的小数位取整，避免浮点误差。 */
export function sumAmountTexts(amounts: readonly (string | undefined)[]) {
  let total = 0;
  let decimals = 0;
  for (const amount of amounts) {
    const text = amount?.trim() ?? "";
    if (!signedAmountPattern.test(text)) continue;
    decimals = Math.max(decimals, text.split(".")[1]?.length ?? 0);
    total += Number(text);
  }
  return Number(total.toFixed(decimals));
}

/** 正数金额文本取负，用于把「优惠抵扣」从合计里减去。 */
export function negateAmountText(amount: string) {
  const text = amount.trim();
  return text && !text.startsWith("-") ? `-${text}` : text;
}

/**
 * 明细的业务金额合计（原支出最多抵到零，退款 / 报销超出部分计入收入）：
 * 标准记账的汇总与小票的净额共用同一口径。`hasBusinessOffset` 为有明细存在核销。
 */
export function sumTransactionItemBusinessTotals(
  items: readonly {
    amount: string;
    businessNetAmount?: string;
    /** 「优惠抵扣」明细（#835）：金额为正数，从支出里减去。 */
    discount?: boolean;
    type: TransactionType;
  }[],
) {
  const total = (type: TransactionType) =>
    sumAmountTexts(
      items
        .filter((item) => item.type === type)
        .map((item) =>
          item.discount
            ? negateAmountText(item.amount)
            : (item.businessNetAmount ?? item.amount),
        ),
    );
  return {
    businessExpenseTotal: total("expense"),
    businessIncomeTotal: total("income"),
    hasBusinessOffset: items.some((item) =>
      hasBusinessNetAmountOffset(item.amount, item.businessNetAmount),
    ),
  };
}

export function buildCategoryPickerGroups(
  categories: TransactionCategoryOption[],
) {
  return categories.reduce<CategoryPickerGroup[]>((groups, category) => {
    const groupId =
      category.parentId ??
      (isRootExpenseSystemKey(category.systemKey) ? category.id : "");
    const groupName = category.parentName ?? category.name;
    const group = groups.find((currentGroup) => currentGroup.id === groupId);

    if (group) {
      group.categories.push(category);
      return groups;
    }

    groups.push({
      categories: [category],
      iconName: category.parentId
        ? (category.parentIconName ?? null)
        : (category.iconName ?? null),
      id: groupId,
      name: groupName,
    });
    return groups;
  }, []);
}

/** 大分类里第一个未被禁用的小分类（#1046）；没有时返回空字符串。 */
export function getFirstEnabledCategoryId(
  group: CategoryPickerGroup | undefined,
  disabledCategoryType?: TransactionType,
) {
  return (
    group?.categories.find((option) => option.type !== disabledCategoryType)
      ?.id ?? ""
  );
}

export function getDefaultPickerCategory(
  groups: readonly CategoryPickerGroup[],
  disabledCategoryType?: TransactionType,
) {
  for (const group of groups) {
    const categoryId = getFirstEnabledCategoryId(group, disabledCategoryType);
    if (categoryId) return { groupId: group.id, categoryId };
  }
  return { groupId: groups[0]?.id ?? "", categoryId: "" };
}

export function isValidMoneyText(value: string, currency?: string) {
  return isValidTransactionAmountText(value, { currency });
}

/** 未关联原支出的系统退款 / 报销明细不能当作普通收入。 */
export function getMissingIncomeLinkKind(
  item: Pick<
    TransactionItemSummary,
    "category" | "refundCandidate" | "reimbursementCandidate"
  >,
): "refund" | "reimbursement" | null {
  if (item.category?.systemKey === "refund" && !item.refundCandidate)
    return "refund";
  if (
    item.category?.systemKey === "reimbursement" &&
    !item.reimbursementCandidate
  )
    return "reimbursement";
  return null;
}

export function isValidTransactionFormItem(
  item: TransactionFormItem,
  currency?: string,
) {
  return item.categoryId.length > 0 && isValidMoneyText(item.amount, currency);
}

/** 定期记账的内容：分类、金额可以先空着（待输入），填了的金额要有效。 */
export function isValidTemplateFormItem(
  item: TransactionFormItem,
  currency?: string,
) {
  return !item.amount.trim() || isValidMoneyText(item.amount, currency);
}
