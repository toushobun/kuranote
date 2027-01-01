import type { CurrentLedger } from "internal/ledger";
import type { AccountQueryService } from "internal/account";
import type { CategoryQueryService } from "internal/category";
import type { TransactionRecordDbRow } from "internal/db-types";
import type { TransactionFilters } from "internal/transaction/entity/transactionGrouping";
import { buildTransactionListItem } from "internal/transaction/util/buildTransactionListItem";
import type { MerchantQueryService } from "internal/merchant";
import type { TransactionContextRepository } from "internal/transaction/repository/transactionRepository";
import type { TransactionListItem } from "internal/transaction/service/read/transactionReadModels";

import { getTransactionGroupContextLookups } from "internal/transaction/util/grouping/contextLookups";
import {
  filterTransactionItemsForDisplay,
  filterTransactionRecords,
  normalizeTransactionFilters,
} from "internal/transaction/util/grouping/filters";
import { listRecordAccountMovements } from "internal/transaction/util/grouping/recordAccounts";
import type { TransactionGroupLoaderContext } from "internal/transaction/util/grouping/types";
import type { TransactionListGroupContext } from "internal/transaction/util/grouping/recordContribution";
import { groupByKey } from "utils/collections";

type TransactionReadBaseDependencies = {
  accountQueryService: AccountQueryService;
  categoryQueryService: CategoryQueryService;
  currentUserId: string;
  merchantQueryService: MerchantQueryService;
};

export type TransactionReadDependencies<
  TRepository = TransactionContextRepository,
> = TransactionReadBaseDependencies & {
  transactionRepository: TRepository;
};

export async function loadTransactionGroupLoaderContext(
  dependencies: TransactionReadDependencies,
  currentLedger: CurrentLedger,
): Promise<TransactionGroupLoaderContext> {
  const records = await dependencies.transactionRepository.listRecords({
    includeAttachmentCount: true,
    ledgerId: currentLedger.id,
    recordType: "all",
  });
  return loadTransactionGroupLoaderContextForRecords(
    dependencies,
    currentLedger,
    records,
  );
}

export async function loadTransactionGroupLoaderContextForRecords(
  dependencies: TransactionReadDependencies,
  currentLedger: CurrentLedger,
  records: TransactionRecordDbRow[],
  /** 列表要显示照片标记时传入：照片张数与明细同一轮读取，不再先等记录再等照片。 */
  { includeAttachmentCount = false }: { includeAttachmentCount?: boolean } = {},
): Promise<TransactionGroupLoaderContext> {
  const recordIds = records.map((record) => record.id);

  if (recordIds.length === 0) {
    return {
      accountColorById: new Map(),
      accounts: [],
      categories: [],
      currentLedger,
      holderIdsByAccountId: new Map(),
      items: [],
      merchants: [],
      payments: [],
      records: [],
      recorders: [],
      showRecorder: false,
    };
  }

  const merchantIds = [
    ...new Set(
      records
        .map((record) => record.merchant_id)
        .filter((merchantId): merchantId is string => merchantId !== null),
    ),
  ];
  const recorderIds = [
    ...new Set(
      records
        .map((record) => record.created_by)
        .filter((id): id is string => typeof id === "string"),
    ),
  ];
  const normalRecordIds = records
    .filter((record) => record.type === "normal")
    .map((record) => record.id);
  // 商家名与记录人只看记录本身，和明细在同一轮读取。
  const [
    items,
    payments,
    normalRateRows,
    attachmentCounts,
    merchants,
    recorders,
  ] = await Promise.all([
    dependencies.transactionRepository.listItems(currentLedger.id, recordIds),
    normalRecordIds.length > 0
      ? dependencies.transactionRepository.listPayments(
          currentLedger.id,
          normalRecordIds,
        )
      : Promise.resolve([]),
    dependencies.transactionRepository.loadRecordRates(
      currentLedger.id,
      normalRecordIds,
    ),
    includeAttachmentCount && normalRecordIds.length > 0
      ? dependencies.transactionRepository.loadAttachmentCounts(
          currentLedger.id,
          normalRecordIds,
        )
      : Promise.resolve(null),
    dependencies.merchantQueryService.findSummariesByIds({
      ledgerId: currentLedger.id,
      merchantIds,
    }),
    dependencies.transactionRepository.findUserSummaries(
      currentLedger.id,
      recorderIds,
    ),
  ]);
  const itemsByRecordId = groupByKey(
    items,
    (item) => item.transaction_record_id,
  );
  // 不增加普通记录查询负担：仅在存在手续费转账时追加读取其当天汇率。
  const feeTransferRecordIds = records
    .filter(
      (record) =>
        record.type === "transfer" &&
        (itemsByRecordId.get(record.id) ?? []).some(
          (item) => item.category_id !== null,
        ),
    )
    .map((record) => record.id);
  const paymentsByRecordId = groupByKey(
    payments,
    (payment) => payment.transaction_record_id,
  );
  const accountIds = [
    ...new Set(
      records.flatMap((record) =>
        listRecordAccountMovements(
          record,
          itemsByRecordId.get(record.id) ?? [],
          paymentsByRecordId.get(record.id) ?? [],
        ).map((movement) => movement.accountId),
      ),
    ),
  ];
  const categoryIds = [
    ...new Set(
      items
        .map((item) => item.category_id)
        .filter((categoryId): categoryId is string => categoryId !== null),
    ),
  ];

  // 手续费转账的汇率与账户、分类等名字同一轮读取。
  const [feeRateRows, accountContext, categories] = await Promise.all([
    feeTransferRecordIds.length > 0
      ? dependencies.transactionRepository.loadRecordRates(
          currentLedger.id,
          feeTransferRecordIds,
        )
      : Promise.resolve([]),
    dependencies.accountQueryService.getTransactionContext({
      accountIds,
      ledgerId: currentLedger.id,
      userId: dependencies.currentUserId,
    }),
    dependencies.categoryQueryService.findSummariesByIds({
      categoryIds,
      ledgerId: currentLedger.id,
      userId: dependencies.currentUserId,
    }),
  ]);
  const rateByRecordId = new Map(
    [...normalRateRows, ...feeRateRows].map((rate) => [rate.record_id, rate]),
  );
  const recordsWithRates = records.map((record) => {
    const rate = rateByRecordId.get(record.id);
    return {
      ...record,
      ...(attachmentCounts && record.type === "normal"
        ? { attachment_count: attachmentCounts.get(record.id) ?? 0 }
        : {}),
      record_currency: rate?.record_currency ?? null,
      ledger_rate:
        record.type === "normal" || feeTransferRecordIds.includes(record.id)
          ? (rate?.ledger_rate ?? null)
          : 1,
    };
  });
  return {
    accountColorById: accountContext.accountColorById,
    accounts: accountContext.accounts,
    categories,
    currentLedger,
    holderIdsByAccountId: accountContext.holderIdsByAccountId,
    items,
    merchants,
    payments,
    records: recordsWithRates,
    recorders,
    showRecorder: accountContext.showRecorder,
  };
}

export function buildTransactionListItemsFromContext(
  records: TransactionRecordDbRow[],
  context: TransactionGroupLoaderContext,
  filters: TransactionFilters,
  group?: TransactionListGroupContext,
): TransactionListItem[] {
  const lookups = getTransactionGroupContextLookups(context);
  const normalizedFilters = normalizeTransactionFilters(filters);
  const recordById = new Map(
    context.records.map((record) => [record.id, record]),
  );
  return records.map((record) =>
    buildTransactionListItem({
      accountById: lookups.accountById,
      accountColorById: context.accountColorById,
      categoryById: lookups.categoryById,
      fallbackCurrency: context.currentLedger.baseCurrency,
      filters: normalizedFilters,
      group,
      holderIdsByAccountId: context.holderIdsByAccountId,
      ledgerId: context.currentLedger.id,
      merchantById: lookups.merchantById,
      payments: lookups.paymentsByRecordId.get(record.id) ?? [],
      record: recordById.get(record.id) ?? record,
      recorderById: lookups.recorderById,
      recordItems: lookups.itemsByRecordId.get(record.id) ?? [],
      showRecorder: context.showRecorder ?? true,
    }),
  );
}

export function buildFilteredTransactionListItems(
  context: TransactionGroupLoaderContext,
  filters: TransactionFilters,
) {
  const records = filterTransactionRecords(context, filters);
  return buildTransactionListItemsFromContext(
    records,
    {
      ...context,
      items: filterTransactionItemsForDisplay(context, filters, records),
    },
    filters,
  );
}
