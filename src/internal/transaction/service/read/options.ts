import { isRootExpenseSystemKey } from "utils/categorySystemKeys";
import type { CurrentLedger } from "internal/ledger";
import type { CategorySummaryDbRow } from "internal/db-types";
import { compareDisplayText } from "utils/collections";
import {
  unassignedAccountHolderId,
  unassignedAccountHolderLabel,
} from "internal/transaction/entity/transactionGrouping";
import type {
  TransactionFilterOptionsRepository,
  TransactionFormRepository,
} from "internal/transaction/repository/transactionRepository";
import type { TransactionReadDependencies } from "internal/transaction/service/read/transactionContext";
import type {
  TransactionAccountOption,
  TransactionCategoryOption,
  TransactionEntryOptions,
  TransactionFilterOptions,
  TransactionFormOptions,
  TransactionMemberOption,
} from "internal/transaction/service/read/transactionReadModels";

export async function loadTransactionFormOptions(
  dependencies: TransactionReadDependencies<TransactionFormRepository>,
  currentLedger: CurrentLedger,
): Promise<TransactionFormOptions> {
  const { merchantOptions, ...options } = await loadFormOptionsWith(
    dependencies,
    currentLedger,
    dependencies.accountQueryService.listTransactionOptions({
      ledgerId: currentLedger.id,
      userId: dependencies.currentUserId,
    }),
    dependencies.merchantQueryService.listActiveOptions({
      ledgerId: currentLedger.id,
    }),
  );
  return { ...options, merchantOptions };
}

/** 新增记账（#943）：账户带持有人，商家带商家分类，另附商家分类列表。 */
export async function loadTransactionEntryOptions(
  dependencies: TransactionReadDependencies<TransactionFormRepository>,
  currentLedger: CurrentLedger,
): Promise<TransactionEntryOptions> {
  const { merchantOptions, ...options } = await loadFormOptionsWith(
    dependencies,
    currentLedger,
    dependencies.accountQueryService.listTransactionOptionsWithHolders({
      ledgerId: currentLedger.id,
      userId: dependencies.currentUserId,
    }),
    dependencies.merchantQueryService.listActiveOptionsWithTags({
      ledgerId: currentLedger.id,
    }),
  );
  return {
    ...options,
    merchantOptions: merchantOptions.merchants,
    merchantTags: merchantOptions.tags,
  };
}

async function loadFormOptionsWith<
  Account extends TransactionAccountOption,
  Merchants,
>(
  dependencies: TransactionReadDependencies<TransactionFormRepository>,
  currentLedger: CurrentLedger,
  accountOptionsPromise: Promise<Account[]>,
  merchantOptionsPromise: Promise<Merchants>,
) {
  const [accountOptions, categoryRows, merchantOptions] = await Promise.all([
    accountOptionsPromise,
    dependencies.categoryQueryService.listActiveSummaries({
      includeSystem: true,
      ledgerId: currentLedger.id,
      userId: dependencies.currentUserId,
    }),
    merchantOptionsPromise,
  ]);
  return {
    accountOptions,
    categoryOptions: buildFormCategoryOptions(categoryRows),
    merchantOptions,
    multiAccountPaymentEnabled:
      currentLedger.multiAccountPaymentEnabled ?? false,
    transactionItemSpecialStatusEnabled:
      currentLedger.transactionItemSpecialStatusEnabled ?? false,
  };
}

export async function loadTransactionFilterOptions(
  dependencies: TransactionReadDependencies<TransactionFilterOptionsRepository>,
  currentLedger: CurrentLedger,
): Promise<TransactionFilterOptions> {
  const [accounts, holders, categoryRows, merchants, memberIds] =
    await Promise.all([
      dependencies.accountQueryService.listTransactionOptionsWithHolders({
        ledgerId: currentLedger.id,
        userId: dependencies.currentUserId,
      }),
      dependencies.accountQueryService.listTransactionHolderOptions({
        ledgerId: currentLedger.id,
        userId: dependencies.currentUserId,
      }),
      dependencies.categoryQueryService.listActiveSummaries({
        includeSystem: true,
        ledgerId: currentLedger.id,
        userId: dependencies.currentUserId,
      }),
      dependencies.merchantQueryService.listActiveOptionsWithTags({
        ledgerId: currentLedger.id,
      }),
      dependencies.transactionRepository.listActiveMemberIds(currentLedger.id),
    ]);
  const members = await loadMemberOptions(
    dependencies,
    currentLedger.id,
    memberIds,
  );

  return {
    accounts,
    categories: buildFilterCategoryOptions(categoryRows),
    holders: [
      ...holders,
      { id: unassignedAccountHolderId, name: unassignedAccountHolderLabel },
    ],
    members,
    merchants: merchants.merchants,
    merchantTags: merchants.tags,
    transactionItemSpecialStatusEnabled:
      currentLedger.transactionItemSpecialStatusEnabled ?? false,
  };
}

async function loadMemberOptions(
  dependencies: TransactionReadDependencies<TransactionFilterOptionsRepository>,
  ledgerId: string,
  memberUserIds: string[],
): Promise<TransactionMemberOption[]> {
  return (
    await dependencies.transactionRepository.findUserSummaries(
      ledgerId,
      memberUserIds,
    )
  )
    .map((member) => ({ id: member.id, name: member.display_name }))
    .sort((left, right) => compareDisplayText(left.name, right.name));
}

export function buildFormCategoryOptions(
  rows: CategorySummaryDbRow[],
): TransactionCategoryOption[] {
  const parentRows = rows.filter((row) => row.parent_id === null);
  const parentIds = new Set(parentRows.map((row) => row.id));
  const childRowsByParentId = new Map<string, CategorySummaryDbRow[]>();

  for (const row of rows) {
    if (row.parent_id === null) continue;

    const childRows = childRowsByParentId.get(row.parent_id);
    if (childRows) {
      childRows.push(row);
      continue;
    }

    childRowsByParentId.set(row.parent_id, [row]);
  }

  const categoryOptions: TransactionCategoryOption[] = parentRows.flatMap(
    (parentRow) => [
      ...(isRootExpenseSystemKey(parentRow.system_key)
        ? [
            {
              iconName: parentRow.icon_name ?? null,
              id: parentRow.id,
              name: parentRow.name,
              parentId: null,
              parentName: null,
              systemKey: parentRow.system_key,
              type: parentRow.type,
            },
          ]
        : []),
      ...(childRowsByParentId.get(parentRow.id) ?? []).map((row) => ({
        iconName: row.icon_name ?? null,
        id: row.id,
        name: row.name,
        parentIconName: parentRow.icon_name ?? null,
        parentId: parentRow.id,
        parentName: parentRow.name,
        ...(row.system_key ? { systemKey: row.system_key } : {}),
        type: row.type,
      })),
    ],
  );

  for (const row of rows) {
    if (row.parent_id === null || parentIds.has(row.parent_id)) continue;

    categoryOptions.push({
      iconName: row.icon_name ?? null,
      id: row.id,
      name: row.name,
      parentId: row.parent_id,
      parentName: null,
      ...(row.system_key ? { systemKey: row.system_key } : {}),
      type: row.type,
    });
  }

  return categoryOptions;
}

export function buildFilterCategoryOptions(
  rows: CategorySummaryDbRow[],
): TransactionCategoryOption[] {
  const parentNameById = new Map(
    rows
      .filter((row) => row.parent_id === null)
      .map((row) => [row.id, row.name]),
  );
  return rows.map((row) => ({
    iconName: row.icon_name ?? null,
    id: row.id,
    name: row.name,
    parentId: row.parent_id,
    parentName: row.parent_id
      ? (parentNameById.get(row.parent_id) ?? null)
      : null,
    ...(row.system_key ? { systemKey: row.system_key } : {}),
    type: row.type,
  }));
}
