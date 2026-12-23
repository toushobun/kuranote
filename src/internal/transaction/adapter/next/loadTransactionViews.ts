"use server";

import {
  resolveOffsetEntry,
  type NewTransactionEntrySearchParams,
} from "./newTransactionEntry";
import { notFound } from "next/navigation";
import { buildTransactionCopyDraft } from "./transactionCopyDraft";

import { getCurrentLedgerOrRedirect } from "internal/ledger/adapter/next/currentLedger";
import { createRequestContainer } from "internal/container";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import type {
  FrequentMerchant,
  TransactionLinkCandidatePageInput,
  TransactionFilters,
  TransactionGroupBy,
  TransactionGroupPage,
  TransactionMonthPage,
} from "internal/transaction";
import { defaultTransactionFilters } from "internal/transaction";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getContext() {
  const [currentLedger, dependencies] = await Promise.all([
    getCurrentLedgerOrRedirect(),
    createServerRequestDependencies(),
  ]);
  const transaction = createRequestContainer(dependencies).transaction;
  return {
    currentLedger,
    logger: dependencies.logger,
    merchantEntryQueryService: transaction.merchantEntryQueryService,
    service: transaction.service,
  };
}

// 常用商家与全部商家一起出现；获取失败时按空列表处理，不阻断记账。
function loadFrequentMerchants({
  currentLedger,
  logger,
  merchantEntryQueryService,
}: Awaited<ReturnType<typeof getContext>>) {
  return merchantEntryQueryService
    .getFrequentMerchants({ ledgerId: currentLedger.id })
    .catch((error: unknown): FrequentMerchant[] => {
      logger.error("[transaction] failed to load frequent merchants", {
        errorName: error instanceof Error ? error.name : "unknown",
      });
      return [];
    });
}

export async function loadNewTransactionView(
  params: NewTransactionEntrySearchParams = {},
) {
  const context = await getContext();
  const { currentLedger, service } = context;
  const source = resolveOffsetEntry(params);
  const [view, frequentMerchants, offsetEntry] = await Promise.all([
    service.getNewView(currentLedger),
    loadFrequentMerchants(context),
    source
      ? context.merchantEntryQueryService.getOffsetEntry({
          ledgerId: currentLedger.id,
          ...source,
        })
      : Promise.resolve(null),
  ]);
  return { ...view, frequentMerchants, offsetEntry };
}

export async function loadEditTransactionView(transactionRecordId: string) {
  if (!uuidPattern.test(transactionRecordId)) notFound();
  const context = await getContext();
  const { currentLedger, service } = context;
  const [view, frequentMerchants] = await Promise.all([
    service.getEditEntryView(currentLedger, transactionRecordId),
    // 小票换商家时的常用商家（#962）。
    loadFrequentMerchants(context),
  ]);
  if (!view) notFound();
  return { ...view, frequentMerchants };
}

/** 明细左滑「复制」（#1387）：读出原记录带到记一笔；找不到或不能复制时按普通新增处理。 */
export async function loadTransactionCopyDraft(transactionRecordId?: string) {
  if (!transactionRecordId || !uuidPattern.test(transactionRecordId))
    return null;
  const { currentLedger, service } = await getContext();
  const view = await service.getEditEntryView(
    currentLedger,
    transactionRecordId,
  );
  return view ? buildTransactionCopyDraft(view.initialValues) : null;
}

export async function loadTransactionFilterOptions() {
  const context = await getContext();
  const [options, frequentMerchants] = await Promise.all([
    context.service.getFilterOptions(context.currentLedger),
    // 筛选选商家复用记账的选商家画面（#1310），同样显示常用商家。
    loadFrequentMerchants(context),
  ]);
  return { ...options, frequentMerchants };
}

export async function loadStep4TransactionGroupView(
  groupBy: TransactionGroupBy = "month",
  filters: TransactionFilters = defaultTransactionFilters,
) {
  const { currentLedger, service } = await getContext();
  return service.getGroupView(currentLedger, groupBy, filters);
}

export async function loadStep4TransactionGroupPage(
  groupBy: TransactionGroupBy,
  offset: number,
  filters: TransactionFilters = defaultTransactionFilters,
): Promise<TransactionGroupPage> {
  const { currentLedger, service } = await getContext();
  return service.getGroupPage(currentLedger, groupBy, offset, filters);
}

export async function loadStep4TransactionGroupItems(
  groupBy: TransactionGroupBy,
  groupKey: string,
  offset: number,
  filters: TransactionFilters = defaultTransactionFilters,
): Promise<TransactionMonthPage> {
  const { currentLedger, service } = await getContext();
  return service.getGroupItems(
    currentLedger,
    groupBy,
    groupKey,
    offset,
    filters,
  );
}

export async function loadTransactionSearchView(rawQuery: string) {
  const { currentLedger, service } = await getContext();
  return service.getSearchView(currentLedger, rawQuery);
}

export async function loadTransactionSearchGroupPage(
  rawQuery: string,
  offset: number,
): Promise<TransactionGroupPage> {
  const { currentLedger, service } = await getContext();
  return service.getSearchGroupPage(currentLedger, rawQuery, offset);
}

export async function loadTransactionSearchGroupItems(
  rawQuery: string,
  monthKey: string,
  offset: number,
): Promise<TransactionMonthPage> {
  const { currentLedger, service } = await getContext();
  return service.getSearchGroupItems(currentLedger, rawQuery, monthKey, offset);
}

/** 打开和加载更多共用扁平候选分页，不读取月份分组。 */
export async function loadRefundPickerPage(
  input: TransactionLinkCandidatePageInput = {},
) {
  return loadLinkPickerPage("refund", input);
}

async function loadLinkPickerPage(
  kind: "refund" | "reimbursement",
  input: TransactionLinkCandidatePageInput,
) {
  const { currentLedger, service } = await getContext();
  return service.getLinkCandidatePage(currentLedger, kind, {
    ...input,
    merchantId:
      input.merchantId && uuidPattern.test(input.merchantId)
        ? input.merchantId
        : undefined,
  });
}

export async function loadReimbursementPickerPage(
  input: TransactionLinkCandidatePageInput = {},
) {
  return loadLinkPickerPage("reimbursement", input);
}
