import type { MerchantSummary } from "internal/merchant";
import type { CurrentLedger } from "internal/ledger";
import { canModifyTransaction, canWriteTransaction } from "internal/ledger";
import type {
  TransactionItemDbRow,
  TransactionRecordDbRow,
} from "internal/db-types";
import type {
  TransactionIncomeLinkData,
  TransactionIncomeLinkedItem,
  TransactionIncomeLinkRepository,
  TransactionLinkAllocation,
} from "internal/transaction/repository/transactionIncomeLinkRepository";
import type { TransactionFormRepository } from "internal/transaction/repository/transactionRepository";
import {
  excludeDisabledAccounts,
  loadTransactionEntryOptions,
  loadTransactionFormOptions,
} from "internal/transaction/service/read/options";
import type { TransactionReadDependencies } from "internal/transaction/service/read/transactionContext";
import type {
  EditTransactionEntryView,
  EditTransactionView,
  NewTransactionView,
  TransactionAccountOption,
  TransactionCategoryOption,
  TransactionFormOptions,
  TransferEditInitialValues,
} from "internal/transaction/service/read/transactionReadModels";
import type { TransactionEditRestriction } from "internal/transaction/entity/transactionReadModels";
import type { TransactionType } from "internal/transaction/entity/transactionType";
import {
  fromTransactionSpecialStatusStorageValue,
  resolveTransactionBusinessStatus,
} from "internal/transaction/entity/transactionSpecialStatus";
import {
  formatRefundMinorUnits,
  hasTransactionItemOffset,
  toRefundMinorUnits,
} from "internal/transaction/util/refundAllocation";
import { transactionFallbackLabels } from "internal/transaction/util/transactionFallbackLabels";
import {
  buildTransactionRecordMeta,
  getRecordMetaUserIds,
} from "internal/transaction/util/buildTransactionRecordMeta";
import { requireItemAccountId } from "internal/transaction/util/grouping/recordAccounts";
import {
  hasBusinessNetAmountOffset,
  toEntryItemAmount,
} from "utils/transactions";
import { getAmountDecimalPlaces } from "utils/transactionAmountInput";

type TransactionFormReadDependencies =
  TransactionReadDependencies<TransactionFormRepository> & {
    transactionIncomeLinkRepository?: TransactionIncomeLinkRepository;
  };

export function areAccountIdsAvailable(
  accountIds: readonly string[],
  accountOptions: readonly { id: string }[],
): boolean {
  const availableAccountIds = new Set(
    accountOptions.map((account) => account.id),
  );
  return accountIds.every((accountId) => availableAccountIds.has(accountId));
}

export async function getNewTransactionView(
  dependencies: TransactionReadDependencies<TransactionFormRepository>,
  currentLedger: CurrentLedger,
): Promise<NewTransactionView> {
  const options = await loadTransactionEntryOptions(
    dependencies,
    currentLedger,
  );
  return {
    ...options,
    accountOptions: excludeDisabledAccounts(options.accountOptions),
    disabledAccountOptions: options.accountOptions.filter(
      (account) => account.is_disabled,
    ),
    canWriteTransactions: canWriteTransaction(currentLedger.currentUserRole),
    ledgerId: currentLedger.id,
    ledgerName: currentLedger.name,
  };
}

export function getEditTransactionView(
  dependencies: TransactionFormReadDependencies,
  currentLedger: CurrentLedger,
  transactionRecordId: string,
): Promise<EditTransactionView | null> {
  return buildEditTransactionView(
    dependencies,
    currentLedger,
    transactionRecordId,
    loadTransactionFormOptions,
  );
}

/** 编辑记账页（#962）：小票的选择商家 / 账户与新增记账使用相同的选项。 */
export async function getEditTransactionEntryView(
  dependencies: TransactionFormReadDependencies,
  currentLedger: CurrentLedger,
  transactionRecordId: string,
): Promise<EditTransactionEntryView | null> {
  const [view, attachmentCount] = await Promise.all([
    buildEditTransactionView(
      dependencies,
      currentLedger,
      transactionRecordId,
      loadTransactionEntryOptions,
    ),
    // 与记录一起并行读取张数：没有照片时编辑页不再请求照片、也不显示读取中。
    dependencies.transactionRepository.countAttachments(
      currentLedger.id,
      transactionRecordId,
    ),
  ]);
  return (
    view && {
      ...view,
      attachmentCount,
      ledgerId: currentLedger.id,
      canWriteTransactions: canWriteTransaction(currentLedger.currentUserRole),
    }
  );
}

async function buildEditTransactionView<
  Options extends Pick<
    TransactionFormOptions,
    "accountOptions" | "categoryOptions"
  >,
>(
  dependencies: TransactionFormReadDependencies,
  currentLedger: CurrentLedger,
  transactionRecordId: string,
  loadOptions: (
    dependencies: TransactionFormReadDependencies,
    currentLedger: CurrentLedger,
  ) => Promise<Options>,
): Promise<EditTransactionView<Options> | null> {
  const [loadedOptions, record] = await Promise.all([
    loadOptions(dependencies, currentLedger),
    dependencies.transactionRepository.findActiveRecord(
      currentLedger.id,
      transactionRecordId,
    ),
  ]);
  if (!record) return null;

  const canModify = canModifyTransaction({
    createdBy: record.created_by ?? null,
    role: currentLedger.currentUserRole,
    userId: dependencies.currentUserId,
  });
  const [items, payments, recordMeta] = await Promise.all([
    dependencies.transactionRepository.listItems(currentLedger.id, [
      transactionRecordId,
    ]),
    dependencies.transactionRepository.listPayments(currentLedger.id, [
      transactionRecordId,
    ]),
    loadTransactionRecordMeta(dependencies, currentLedger.id, record),
  ]);
  // 普通记录的付款账户来自 transaction_payment；转账 / 余额调整仍看明细账户。
  const recordAccountIds =
    record.type === "normal"
      ? payments.map((payment) => payment.account_id)
      : items.map(requireItemAccountId);
  // 记录已用的停用账户照常可选、可改；其他停用的账户不出现在选择里（#1597）。
  const options = {
    ...loadedOptions,
    accountOptions: excludeDisabledAccounts(
      loadedOptions.accountOptions,
      recordAccountIds,
    ),
  };
  const hasArchivedAccount = !areAccountIdsAvailable(
    recordAccountIds,
    options.accountOptions,
  );
  // 已归档账户不在选项里；转账与普通记录另外读取，只读时仍按记录实际币种与名称显示（#962、#966）。
  const archivedAccountOptions =
    hasArchivedAccount && record.type !== "balance_adjustment"
      ? await loadArchivedAccountOptions(
          dependencies,
          currentLedger,
          recordAccountIds,
          options.accountOptions,
        )
      : [];
  const currencyByAccountId = new Map(
    [...options.accountOptions, ...archivedAccountOptions].map((account) => [
      account.id,
      account.currency,
    ]),
  );
  // 有限制时编辑页显示只读详情（#928）；删除仍按修改权限判断。
  const editRestriction: TransactionEditRestriction | null = !canModify
    ? "permission"
    : hasArchivedAccount
      ? "archivedAccount"
      : null;

  if (record.type === "balance_adjustment") {
    const item = items[0];
    if (
      items.length !== 1 ||
      !item ||
      !Number.isFinite(Number(item.balance_delta)) ||
      Number(item.balance_delta) === 0
    )
      return null;
    const accountId = requireItemAccountId(item);
    const context =
      await dependencies.accountQueryService.getTransactionContext({
        accountIds: [accountId],
        ledgerId: currentLedger.id,
        userId: dependencies.currentUserId,
      });
    const account = context.accounts.find(
      (account) => account.id === accountId,
    );
    return {
      ...options,
      canDelete: canModify,
      // 余额调整的账户已归档时仍可修改时间与备注（只禁止删除），因此只按权限限制。
      editRestriction: canModify ? null : "permission",
      initialValues: {
        type: "balance_adjustment",
        accountId,
        accountIconUrl: account?.icon_url,
        accountName: account?.name ?? transactionFallbackLabels.account,
        currency: account?.currency ?? currentLedger.baseCurrency,
        signedDelta: item.balance_delta!,
        transactionAt: record.transaction_at,
        transactionRecordId: record.id,
        note: record.note ?? "",
        accountArchived: hasArchivedAccount,
      },
      ledgerName: currentLedger.name,
      recordMeta,
    };
  }
  if (record.type === "transfer") {
    const transferItems = items.filter((item) => item.category_id === null);
    const feeItems = items.filter((item) => item.category_id !== null);
    const feeItem = feeItems[0];
    const fromItems = transferItems.filter(
      (item) => Number(item.balance_delta) < 0,
    );
    const toItems = transferItems.filter(
      (item) => Number(item.balance_delta) > 0,
    );
    const fromItem = fromItems[0];
    const toItem = toItems[0];
    if (
      transferItems.length !== 2 ||
      feeItems.length > 1 ||
      fromItems.length !== 1 ||
      toItems.length !== 1 ||
      !fromItem ||
      !toItem ||
      !isValidTransferPair(
        fromItem,
        toItem,
        currencyByAccountId.get(requireItemAccountId(fromItem)),
        currencyByAccountId.get(requireItemAccountId(toItem)),
      )
    ) {
      return null;
    }
    const fromAccountId = requireItemAccountId(fromItem);
    return {
      ...options,
      archivedAccountOptions,
      canDelete: canModify,
      editRestriction,
      initialValues: {
        accountId: fromAccountId,
        note: record.note ?? "",
        transactionAt: record.transaction_at,
        transactionRecordId: record.id,
        transferFeeAmount: feeItem
          ? formatEditableAmount(
              feeItem.amount,
              currencyByAccountId.get(fromAccountId) ??
                currentLedger.baseCurrency,
            )
          : undefined,
        transferAmount: formatEditableAmount(
          fromItem.amount,
          currencyByAccountId.get(fromAccountId) ?? currentLedger.baseCurrency,
        ),
        transferTargetAccountId: requireItemAccountId(toItem),
        transferTargetAmount: formatEditableAmount(
          toItem.amount,
          currencyByAccountId.get(requireItemAccountId(toItem)) ??
            currentLedger.baseCurrency,
        ),
        type: "transfer" as const,
      } satisfies TransferEditInitialValues,
      ledgerName: currentLedger.name,
      recordMeta,
    };
  }

  if (record.type !== "normal" || items.length === 0) return null;

  const incomeItemIds = items.flatMap((item) =>
    item.id && (item.is_refund_income || item.is_reimbursement_income)
      ? [item.id]
      : [],
  );
  const incomeLinksPromise =
    incomeItemIds.length > 0 && dependencies.transactionIncomeLinkRepository
      ? dependencies.transactionIncomeLinkRepository.listByIncomeItemIds(
          currentLedger.id,
          incomeItemIds,
        )
      : Promise.resolve([]);
  const incomeLinks = await incomeLinksPromise;
  const linkedItems = incomeLinks.flatMap((link) => [
    ...(link.refundItem ? [link.refundItem] : []),
    ...link.reimbursementItems,
  ]);
  const targetItemIds = [
    ...new Set([
      ...items.flatMap((item) => (item.id ? [item.id] : [])),
      ...linkedItems.map((item) => item.id),
    ]),
  ];
  const linkAllocations = dependencies.transactionIncomeLinkRepository
    ? await dependencies.transactionIncomeLinkRepository.listAllocationsByTargetItemIds(
        currentLedger.id,
        targetItemIds,
      )
    : [];
  const allocationByIncomeItemId = new Map(
    linkAllocations.map((allocation) => [allocation.incomeId, allocation]),
  );
  const allocationsByTargetItemId = new Map<
    string,
    TransactionLinkAllocation[]
  >();
  for (const allocation of linkAllocations) {
    const entries = allocationsByTargetItemId.get(allocation.targetId) ?? [];
    entries.push(allocation);
    allocationsByTargetItemId.set(allocation.targetId, entries);
  }
  const candidateAccountOptions = [
    ...options.accountOptions,
    ...archivedAccountOptions,
  ];
  const linkedAccountIds = [
    ...new Set(linkedItems.map((item) => item.accountId)),
  ];
  const linkedMerchantIds = [
    ...new Set(
      linkedItems.flatMap((item) => (item.merchantId ? [item.merchantId] : [])),
    ),
  ];
  const [linkedAccountOptions, linkedMerchants] = await Promise.all([
    areAccountIdsAvailable(linkedAccountIds, candidateAccountOptions)
      ? Promise.resolve([])
      : loadArchivedAccountOptions(
          dependencies,
          currentLedger,
          linkedAccountIds,
          candidateAccountOptions,
        ),
    linkedMerchantIds.length
      ? dependencies.merchantQueryService.findSummariesByIds({
          ledgerId: currentLedger.id,
          merchantIds: linkedMerchantIds,
        })
      : Promise.resolve([]),
  ]);
  candidateAccountOptions.push(...linkedAccountOptions);
  const linkedMerchantById = new Map(
    linkedMerchants.map((merchant) => [merchant.id, merchant]),
  );
  const incomeLinkByItemId = new Map(
    incomeLinks.map((link) => [link.incomeItemId, link]),
  );

  // 记录币种取首个付款账户的币种（各付款账户币种一致），不读明细的账户镜像。
  const currency =
    currencyByAccountId.get(payments[0]?.account_id ?? "") ??
    currentLedger.baseCurrency;

  return {
    ...options,
    archivedAccountOptions,
    canDelete: canModify,
    editRestriction,
    initialValues: {
      ...(record.updated_at
        ? { expectedRecordUpdatedAt: record.updated_at }
        : {}),
      payments: payments.map((payment) => ({
        accountId: payment.account_id,
        amount: formatEditableAmount(payment.amount, currency),
      })),
      items: items.map((item) => {
        const incomeLink = item.id
          ? incomeLinkByItemId.get(item.id)
          : undefined;
        const refundCandidate = buildRefundCandidate(
          incomeLink,
          candidateAccountOptions,
          options.categoryOptions,
          currentLedger.baseCurrency,
          linkedMerchantById,
        );
        const reimbursementCandidate = buildReimbursementCandidate(
          incomeLink,
          candidateAccountOptions,
          options.categoryOptions,
          currentLedger.baseCurrency,
          linkedMerchantById,
        );
        const allocation = item.id
          ? allocationByIncomeItemId.get(item.id)
          : undefined;
        const savedLinkAllocation =
          allocation &&
          allocation.incomeCurrency !== allocation.targetCurrency &&
          allocation.rateDate
            ? {
                actualTargetAmount: allocation.appliedTarget,
                foldedBackAmount: allocation.appliedIncome,
                convertedAmount: allocation.convertedAmount,
                incomeCurrency: allocation.incomeCurrency,
                targetCurrency: allocation.targetCurrency,
                rate: allocation.rate,
                rateDate: allocation.rateDate,
              }
            : undefined;
        const crossCurrencyOffsets = item.id
          ? (allocationsByTargetItemId.get(item.id) ?? [])
              .filter((entry) => entry.incomeCurrency !== entry.targetCurrency)
              .map((entry) => ({
                kind: entry.isRefund
                  ? ("refund" as const)
                  : ("reimbursement" as const),
                incomeAmount: entry.incomeAmount,
                incomeCurrency: entry.incomeCurrency,
                convertedAmount: entry.convertedAmount,
                targetCurrency: entry.targetCurrency,
              }))
          : [];
        const amount = formatEditableAmount(
          toEntryItemAmount(item.amount),
          currency,
        );
        const businessNetAmount = hasBusinessNetAmountOffset(
          item.amount,
          item.business_net_amount,
        )
          ? formatEditableAmount(item.business_net_amount, currency)
          : undefined;

        return {
          amount,
          ...(businessNetAmount === undefined ? {} : { businessNetAmount }),
          businessStatus: resolveTransactionBusinessStatus({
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
          }),
          categoryId: item.category_id ?? "",
          expectedUpdatedAt: item.updated_at,
          id: item.id,
          ...(item.note ? { note: item.note } : {}),
          refundCandidate,
          reimbursementCandidate,
          manuallySettled:
            refundCandidate?.manuallySettled ??
            reimbursementCandidate?.manuallySettled ??
            item.manually_settled === true,
          remainingOffsetAmount: item.remaining_offset_amount ?? undefined,
          savedLinkAllocation,
          crossCurrencyOffsets,
          refundedAmount: item.refunded_amount ?? "0",
          reimbursementAmount: item.reimbursement_amount ?? "0",
          specialStatus: fromTransactionSpecialStatusStorageValue(
            item.special_status ?? null,
          ),
        };
      }),
      merchantId: record.merchant_id ?? "",
      note: record.note ?? "",
      transactionAt: record.transaction_at,
      transactionRecordId: record.id,
      type: resolveNormalTransactionDisplayType(items, options.categoryOptions),
    },
    ledgerName: currentLedger.name,
    recordMeta,
  };
}

/** 编辑页小票底部的「记录 / 修改」（#712）：记录人、修改人的名字与导入来源。 */
async function loadTransactionRecordMeta(
  dependencies: TransactionFormReadDependencies,
  ledgerId: string,
  record: TransactionRecordDbRow,
) {
  const repository = dependencies.transactionRepository;
  const [importSource, memberIds, users] = await Promise.all([
    repository.findImportSource(ledgerId, record.id),
    repository.listActiveMemberIds(ledgerId),
    repository.findUserSummaries(ledgerId, getRecordMetaUserIds(record)),
  ]);
  return buildTransactionRecordMeta({
    importSource,
    record,
    showNames: memberIds.length > 1,
    users,
  });
}

async function loadArchivedAccountOptions(
  dependencies: TransactionFormReadDependencies,
  currentLedger: CurrentLedger,
  accountIds: readonly string[],
  accountOptions: readonly { id: string }[],
): Promise<TransactionAccountOption[]> {
  const availableAccountIds = new Set(
    accountOptions.map((account) => account.id),
  );
  const missingAccountIds = [
    ...new Set(accountIds.filter((id) => !availableAccountIds.has(id))),
  ];
  const context = await dependencies.accountQueryService.getTransactionContext({
    accountIds: missingAccountIds,
    ledgerId: currentLedger.id,
    userId: dependencies.currentUserId,
  });
  return context.accounts.map(({ currency, icon_url, id, name }) => ({
    icon_url,
    currency,
    id,
    name,
  }));
}

function buildRefundCandidate(
  incomeLink: TransactionIncomeLinkData | undefined,
  accounts: TransactionAccountOption[],
  categories: TransactionCategoryOption[],
  fallbackCurrency: string,
  merchants: Map<string, MerchantSummary>,
) {
  const refundItem = incomeLink?.refundItem;
  if (!refundItem) return null;

  return buildIncomeLinkCandidate(
    refundItem,
    accounts,
    categories,
    fallbackCurrency,
    merchants,
  );
}

function buildReimbursementCandidate(
  incomeLink: TransactionIncomeLinkData | undefined,
  accounts: TransactionAccountOption[],
  categories: TransactionCategoryOption[],
  fallbackCurrency: string,
  merchants: Map<string, MerchantSummary>,
) {
  const reimbursementItem = incomeLink?.reimbursementItems[0];
  if (!reimbursementItem) return null;

  return buildIncomeLinkCandidate(
    reimbursementItem,
    accounts,
    categories,
    fallbackCurrency,
    merchants,
  );
}

function buildIncomeLinkCandidate(
  linkedItem: TransactionIncomeLinkedItem,
  accounts: TransactionAccountOption[],
  categories: TransactionCategoryOption[],
  fallbackCurrency: string,
  merchants: Map<string, MerchantSummary>,
) {
  const merchant = linkedItem.merchantId
    ? merchants.get(linkedItem.merchantId)
    : undefined;
  const account = accounts.find((option) => option.id === linkedItem.accountId);
  const category = categories.find(
    (option) => option.id === linkedItem.categoryId,
  );
  const originalAmountUnits = toRefundMinorUnits(linkedItem.amount);
  const refundedAmountUnits = toRefundMinorUnits(linkedItem.refundedAmount);
  const reimbursementAmountUnits = toRefundMinorUnits(
    linkedItem.reimbursementAmount,
  );
  const calculatedRemainingUnits =
    originalAmountUnits !== null &&
    refundedAmountUnits !== null &&
    reimbursementAmountUnits !== null
      ? originalAmountUnits - refundedAmountUnits - reimbursementAmountUnits
      : BigInt(0);
  const remainingRefundableAmount =
    linkedItem.remainingOffsetAmount ??
    formatRefundMinorUnits(calculatedRemainingUnits);
  const hasOffset = hasTransactionItemOffset(
    linkedItem.refundedAmount,
    linkedItem.reimbursementAmount,
  );

  return {
    accountCurrency: account?.currency ?? fallbackCurrency,
    accountId: linkedItem.accountId,
    accountName: account?.name ?? transactionFallbackLabels.account,
    merchantName: merchant?.name ?? null,
    merchantId: linkedItem.merchantId ?? null,
    merchantIconUrl: merchant?.icon_url ?? null,
    amount: linkedItem.amount,
    categoryIconName: category?.iconName ?? null,
    categoryName: category?.name ?? transactionFallbackLabels.category,
    id: linkedItem.id,
    parentCategoryName: category?.parentName ?? null,
    note: linkedItem.note,
    refundedAmount: linkedItem.refundedAmount,
    remainingRefundableAmount,
    reimbursementAmount: linkedItem.reimbursementAmount,
    manuallySettled: linkedItem.manuallySettled === true && hasOffset,
    isSettled: linkedItem.isSettled === true,
    transactionAt: linkedItem.transactionAt,
    transactionRecordId: linkedItem.transactionRecordId,
  };
}

function isValidTransferPair(
  fromItem: TransactionItemDbRow,
  toItem: TransactionItemDbRow,
  fromCurrency?: string,
  toCurrency?: string,
) {
  const fromAmount = Number(fromItem.amount);
  const toAmount = Number(toItem.amount);
  const fromDelta = Number(fromItem.balance_delta);
  const toDelta = Number(toItem.balance_delta);
  return (
    fromAmount > 0 &&
    toAmount > 0 &&
    fromDelta < 0 &&
    toDelta > 0 &&
    fromAmount === Math.abs(fromDelta) &&
    toAmount === Math.abs(toDelta) &&
    (fromCurrency !== toCurrency || fromAmount === toAmount)
  );
}

export function resolveNormalTransactionDisplayType(
  items: TransactionItemDbRow[],
  categoryOptions: TransactionCategoryOption[],
): TransactionType {
  const categoryTypeById = new Map(
    categoryOptions.map((category) => [category.id, category.type] as const),
  );
  let expenseTotal = 0;
  let incomeTotal = 0;

  for (const item of items) {
    const amount = Number(item.amount);
    if (!Number.isFinite(amount)) continue;
    const categoryType = item.category_id
      ? categoryTypeById.get(item.category_id)
      : undefined;
    if (categoryType === "income") incomeTotal += amount;
    else if (categoryType === "expense") expenseTotal += amount;
  }

  if (incomeTotal > expenseTotal) return "income";
  if (expenseTotal > incomeTotal) return "expense";
  return "income";
}

export function formatEditableAmount(amount: string, currency?: string) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return amount;
  const decimals = getAmountDecimalPlaces(currency);
  return String(Number(value.toFixed(decimals)));
}
