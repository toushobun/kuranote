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
  MerchantSpendingTotal,
  SpendingRanking,
  SpendingSubject,
  SpendingSummary,
  TransactionSearchMerchantHit,
  TransactionLinkCandidatePageInput,
  TransactionFilters,
  TransactionGroupBy,
  TransactionGroupPage,
  TransactionMonthPage,
} from "internal/transaction";
import { NotFoundError } from "internal/shared/errors/appError";
import {
  resolveMerchantRepeatPeriod,
  defaultTransactionFilters,
  getSpendingSubjectFilters,
  normalizeTransactionSearchQuery,
  spendingSubjectKinds,
} from "internal/transaction";
import { normalizeSearchText } from "utils/merchants";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getContext() {
  const [currentLedger, dependencies] = await Promise.all([
    getCurrentLedgerOrRedirect(),
    createServerRequestDependencies(),
  ]);
  // 当前账本读取时已核对成员身份，各模块的权限检查直接沿用，少等一轮数据库。
  const { auth } = dependencies;
  const container = createRequestContainer(dependencies, {
    verifiedLedgerMember:
      auth.isAuthenticated && auth.userId === currentLedger.currentUserId
        ? {
            ledgerId: currentLedger.id,
            role: currentLedger.currentUserRole,
            userId: auth.userId,
          }
        : undefined,
  });
  const transaction = container.transaction;
  return {
    currentLedger,
    logger: dependencies.logger,
    container,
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

/**
 * 再记一笔（#1542）：选商家抽屉的商家与常用商家，选了商家时再读这个商家的订单种类。
 * 商家不在当前账本（网址被改过、已删除）时按没选商家处理。
 */
export async function loadMerchantRepeatView(
  merchantId?: string,
  period?: string,
) {
  const context = await getContext();
  const { currentLedger, merchantEntryQueryService } = context;
  const selectedPeriod = resolveMerchantRepeatPeriod(period);
  const [options, frequentMerchants, repeat] = await Promise.all([
    context.container.merchant.service.listActiveOptionsWithTags({
      ledgerId: currentLedger.id,
    }),
    loadFrequentMerchants(context),
    merchantId && uuidPattern.test(merchantId)
      ? merchantEntryQueryService
          .getMerchantRepeatPatterns({
            ledgerId: currentLedger.id,
            merchantId,
            period: selectedPeriod,
          })
          .catch((error: unknown) => {
            if (error instanceof NotFoundError) return null;
            throw error;
          })
      : null,
  ]);
  const merchant = repeat
    ? (options.merchants.find((item) => item.id === merchantId) ?? null)
    : null;
  return {
    frequentMerchants,
    merchant,
    merchants: options.merchants,
    merchantTags: options.tags,
    patterns: merchant && repeat ? repeat.patterns : [],
    period: selectedPeriod,
  };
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

/** 消费详情页的对象来自网址 / 客户端，读取前确认种类与 ID 格式。 */
function requireSpendingSubject(subject: SpendingSubject): SpendingSubject {
  if (
    !spendingSubjectKinds.includes(subject.kind) ||
    !uuidPattern.test(subject.id)
  ) {
    notFound();
  }
  return { id: subject.id, kind: subject.kind };
}

/** 消费详情页（#1502 商家、#1528 分类 / 账户）；切换年份时也用它重新读取。 */
export async function loadSpendingSummary(
  subject: SpendingSubject,
  year?: number,
): Promise<SpendingSummary> {
  const validSubject = requireSpendingSubject(subject);
  const { currentLedger, service } = await getContext();
  return service.getSpendingSummary(
    currentLedger,
    validSubject,
    year !== undefined && Number.isInteger(year) ? year : undefined,
  );
}

/** 消费详情页排行（#1528）：累计按小分类、按商家的收支。 */
export async function loadSpendingRanking(
  subject: SpendingSubject,
): Promise<SpendingRanking> {
  const validSubject = requireSpendingSubject(subject);
  const { currentLedger, service } = await getContext();
  return service.getSpendingRanking(currentLedger, validSubject);
}

/** 明细筛选了某个商家时，筛选结果里这家商家的合计（#1502）。 */
export async function loadTransactionMerchantTotal(
  filters: TransactionFilters,
): Promise<MerchantSpendingTotal | null> {
  if (!filters.merchantId || !uuidPattern.test(filters.merchantId)) {
    return null;
  }
  const { currentLedger, service } = await getContext();
  const totals = await service.getMerchantSpendingTotals(
    currentLedger,
    filters,
  );
  return (
    totals.find((total) => total.merchantId === filters.merchantId) ?? null
  );
}

const searchMerchantHitLimit = 3;

/** 搜索词命中商家名称 / 别名时，在结果上方显示的商家与合计（#1502）。 */
export async function loadTransactionSearchMerchantHits(
  rawQuery: string,
): Promise<TransactionSearchMerchantHit[]> {
  const query = normalizeTransactionSearchQuery(rawQuery);
  const keyword = normalizeSearchText(query);
  if (!keyword) return [];

  const [currentLedger, dependencies] = await Promise.all([
    getCurrentLedgerOrRedirect(),
    createServerRequestDependencies(),
  ]);
  const container = createRequestContainer(dependencies);
  const [{ merchants }, totals] = await Promise.all([
    container.merchant.service.list({
      keyword: "",
      ledgerId: currentLedger.id,
      tagId: null,
    }),
    container.transaction.service.getMerchantSpendingTotals(
      currentLedger,
      defaultTransactionFilters,
      query,
    ),
  ]);
  const totalByMerchantId = new Map(
    totals.map((total) => [total.merchantId, total]),
  );

  return merchants
    .filter((merchant) =>
      [merchant.name, ...merchant.aliases.map((alias) => alias.alias)].some(
        (text) => normalizeSearchText(text).includes(keyword),
      ),
    )
    .flatMap((merchant) => {
      const total = totalByMerchantId.get(merchant.id);
      return total
        ? [
            {
              iconUrl: merchant.icon_url,
              id: merchant.id,
              name: merchant.display_name,
              total,
            },
          ]
        : [];
    })
    .slice(0, searchMerchantHitLimit);
}

/** 消费详情页的明细：按月分组，只看这个对象。 */
function spendingSubjectFilters(subject: SpendingSubject): TransactionFilters {
  return getSpendingSubjectFilters(requireSpendingSubject(subject));
}

export async function loadSpendingTransactionGroupView(
  subject: SpendingSubject,
) {
  const { currentLedger, service } = await getContext();
  return service.getGroupView(
    currentLedger,
    "month",
    spendingSubjectFilters(subject),
  );
}

export async function loadSpendingTransactionGroupPage(
  subject: SpendingSubject,
  offset: number,
): Promise<TransactionGroupPage> {
  const { currentLedger, service } = await getContext();
  return service.getGroupPage(
    currentLedger,
    "month",
    offset,
    spendingSubjectFilters(subject),
  );
}

export async function loadSpendingTransactionGroupItems(
  subject: SpendingSubject,
  groupKey: string,
  offset: number,
): Promise<TransactionMonthPage> {
  const { currentLedger, service } = await getContext();
  return service.getGroupItems(
    currentLedger,
    "month",
    groupKey,
    offset,
    spendingSubjectFilters(subject),
  );
}
