import type {
  ImportExecutionUnit,
  ImportTransactionGroup,
  IncomeExpenseImportRow,
} from "internal/dataImport/entity/importRow";
import type { ImportRowIssue } from "internal/dataImport/entity/importValidationIssue";
import { importIncomeLinkErrorMessages as messages } from "internal/dataImport/errors";
import { ledgerCurrencies } from "internal/ledger";

type LinkFields = Pick<
  IncomeExpenseImportRow,
  | "parentCategoryName"
  | "childCategoryName"
  | "transactionType"
  | "pendingReimbursement"
  | "originalExpenseRow"
>;

/** 系统分类的保留名称，普通分类不能使用。 */
export const importReservedCategoryNames = ["特殊收入", "退款", "报销"];

export function getImportIncomeLinkRole(row: LinkFields) {
  if (row.transactionType !== "income") return null;
  if (row.parentCategoryName !== "特殊收入") return null;
  if (row.childCategoryName === "退款") return "refund";
  if (row.childCategoryName === "报销") return "reimbursement";
  return null;
}

/** 浏览器检查和服务端执行共用；普通收支及转账不受功能开关影响。 */
export function getImportIncomeLinkFeatureIssue(
  units: ImportExecutionUnit[],
  enabled: boolean,
) {
  if (enabled) return null;
  return units.some(
    (unit) =>
      unit.kind === "incomeExpense" &&
      unit.group.items.some(
        (row) => row.pendingReimbursement || getImportIncomeLinkRole(row),
      ),
  )
    ? messages.featureDisabled
    : null;
}

export function getImportIncomeLinkFieldIssue(row: LinkFields) {
  const role = getImportIncomeLinkRole(row);
  if (
    !role &&
    (importReservedCategoryNames.includes(row.parentCategoryName) ||
      importReservedCategoryNames.includes(row.childCategoryName ?? ""))
  ) {
    return { column: "一级分类", message: messages.invalidCategory };
  }
  if (row.pendingReimbursement && row.transactionType !== "expense") {
    return { column: "待报销", message: messages.pendingInvalid };
  }
  if (role && row.originalExpenseRow === undefined) {
    return { column: "原支出行", message: messages.targetRequired };
  }
  if (row.originalExpenseRow !== undefined) {
    if (!role) {
      return { column: "原支出行", message: messages.targetUnexpected };
    }
    if (
      !Number.isSafeInteger(row.originalExpenseRow) ||
      row.originalExpenseRow < 2
    ) {
      return { column: "原支出行", message: messages.targetInvalid };
    }
  }
  return null;
}

/** 按账单而非明细排序；跨批次和同批次都先写原支出。 */
export function orderImportIncomeExpenseGroups(
  groups: ImportTransactionGroup[],
) {
  const byRow = new Map<number, ImportTransactionGroup>();
  for (const group of groups) {
    for (const row of group.items) byRow.set(row.rowNumber, group);
  }
  const dependents = new Map<
    ImportTransactionGroup,
    ImportTransactionGroup[]
  >();
  const counts = new Map<ImportTransactionGroup, number>();
  for (const group of groups) {
    const dependencies = new Set(
      group.items.flatMap((row) => {
        const target = byRow.get(row.originalExpenseRow ?? 0);
        return target ? [target] : [];
      }),
    );
    counts.set(group, dependencies.size);
    for (const target of dependencies) {
      const list = dependents.get(target) ?? [];
      list.push(group);
      dependents.set(target, list);
    }
  }
  const ordered = groups.filter((group) => counts.get(group) === 0);
  for (let index = 0; index < ordered.length; index += 1) {
    for (const dependent of dependents.get(ordered[index]) ?? []) {
      const count = (counts.get(dependent) ?? 0) - 1;
      counts.set(dependent, count);
      if (count === 0) ordered.push(dependent);
    }
  }
  return {
    groups: ordered,
    cyclic: groups.filter((group) => (counts.get(group) ?? 0) > 0),
  };
}

export function validateAndOrderImportIncomeLinks(
  groups: ImportTransactionGroup[],
) {
  const issues: ImportRowIssue[] = [];
  const byRow = new Map<
    number,
    { row: IncomeExpenseImportRow; group: ImportTransactionGroup }
  >();
  for (const group of groups) {
    for (const row of group.items) byRow.set(row.rowNumber, { row, group });
  }
  function issue(row: IncomeExpenseImportRow, message: string) {
    issues.push({
      kind: "row",
      column: "原支出行",
      message,
      rowNumber: row.rowNumber,
      sheet: "incomeExpense",
    });
  }
  for (const group of groups) {
    for (const row of group.items) {
      if (row.originalExpenseRow === undefined) continue;
      const target = byRow.get(row.originalExpenseRow);
      if (!target || target.row.transactionType !== "expense") {
        issue(row, messages.targetNotExpense);
        continue;
      }
      if (target.group === group) {
        issue(row, messages.targetSameGroup);
        continue;
      }
      if (
        getImportIncomeLinkRole(row) === "reimbursement" &&
        !target.row.pendingReimbursement
      ) {
        issue(row, messages.targetNotPending);
        continue;
      }
      const from = row.payments[0].accountCurrency.toUpperCase();
      const to = target.row.payments[0].accountCurrency.toUpperCase();
      if (
        from !== to &&
        (!ledgerCurrencies.some((currency) => currency === from) ||
          !ledgerCurrencies.some((currency) => currency === to))
      ) {
        issue(row, messages.currencyInvalid);
        continue;
      }
      target.row.isLinkTarget = true;
    }
  }
  const ordered = orderImportIncomeExpenseGroups(groups);
  if (issues.length === 0) {
    for (const group of ordered.cyclic) {
      for (const row of group.items) {
        if (row.originalExpenseRow !== undefined) {
          issue(row, messages.dependencyCycle);
        }
      }
    }
  }
  return { groups: ordered.groups, issues };
}
