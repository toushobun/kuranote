import {
  isDiscountSystemKey,
  isExpenseSystemItemKey,
} from "utils/categorySystemKeys";
import {
  transactionLinkCandidatePageInputSchema,
  type TransactionLinkCandidatePageInput,
} from "internal/transaction/schema";
import { toTransactionLinkCandidates } from "internal/transaction/util/transactionLinkCandidates";
import {
  createBalanceAdjustmentSchema,
  type CreateBalanceAdjustmentInput,
  updateBalanceAdjustmentRequestSchema,
  type UpdateBalanceAdjustmentInput,
} from "internal/transaction/schema";
import { balanceAdjustmentErrorMessages } from "internal/transaction/errors";
import {
  canManageMasterData,
  canModifyTransaction,
  canWriteTransaction,
} from "internal/ledger";
import type { CurrentLedger } from "internal/ledger";
import type { AccountQueryService, AccountSummary } from "internal/account";
import type { CategoryQueryService } from "internal/category";
import {
  requireActiveLedgerMemberRole,
  type LedgerAccessService,
} from "internal/ledger";
import type { MerchantQueryService } from "internal/merchant";
import {
  AuthorizationError,
  NotFoundError,
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";
import {
  transactionAccessErrorMessages,
  transactionErrorCodes,
  transactionPaymentValidationErrorMessages,
  transactionSpecialStatusErrorMessages,
  transactionValidationErrorMessages,
  transactionWriteErrorMessages,
} from "internal/transaction/errors";
import type { TransactionBatchVoidSummary } from "internal/transaction/entity/transactionBatchVoid";
import type { TransactionPayment } from "internal/transaction/entity/transactionPayment";
import {
  validateMultiAccountPaymentSetting,
  validateTransactionPayments,
} from "internal/transaction/util/validateTransactionPayments";
import { requireItemAccountId } from "internal/transaction/util/grouping/recordAccounts";
import type {
  TransactionFilters,
  TransactionGroupBy,
} from "internal/transaction/entity/transactionGrouping";
import { defaultTransactionFilters } from "internal/transaction/entity/transactionGrouping";
import type {
  TransactionLinkCandidatePage,
  TransactionGroupPage,
  TransactionMonthPage,
  TransactionSearchView,
} from "internal/transaction/entity/transactionReadModels";
import type { TransactionIncomeLinkRepository } from "internal/transaction/repository/transactionIncomeLinkRepository";
import type {
  CreateNormalTransactionInput,
  CreateTransferTransactionInput,
  TransactionCommandRepository,
  TransactionFilterOptionsRepository,
  TransactionFormRepository,
  TransactionGroupRepository,
  UpdateNormalTransactionInput,
  UpdateTransferTransactionInput,
} from "internal/transaction/repository/transactionRepository";
import {
  loadStep4TransactionGroupItems,
  loadStep4TransactionGroupPage,
  loadStep4TransactionGroupView,
} from "internal/transaction/service/read/groupLoaders";
import {
  loadMerchantSpendingTotals,
  loadSpendingRanking,
  loadSpendingSummary,
} from "internal/transaction/service/read/spending";
import type {
  MerchantSpendingTotal,
  SpendingRanking,
  SpendingSubject,
  SpendingSummary,
} from "internal/transaction/entity/spending";
import {
  loadTransactionSearchGroupItems,
  loadTransactionSearchGroupPage,
  loadTransactionSearchView,
} from "internal/transaction/service/read/searchGroupLoaders";
import {
  areAccountIdsAvailable,
  getEditTransactionEntryView,
  getEditTransactionView,
  getNewTransactionView,
} from "internal/transaction/service/read/transactionFormService";
import { loadFilteredTransactionPage } from "internal/transaction/service/read/filteredTransactionPage";
import {
  getTransactionReadDependencies,
  requireTransactionReadLedger,
  requireTransactionUserId,
  type TransactionReadAccessDependencies,
} from "internal/transaction/service/read/transactionReadAccess";
import { loadTransactionFilterOptions } from "internal/transaction/service/read/options";
import {
  emptyTransactionSearchView,
  normalizeTransactionSearchQuery,
} from "internal/transaction/util/transactionSearchHelpers";
import type {
  EditTransactionEntryView,
  EditTransactionView,
  NewTransactionView,
  TransactionFilterOptions,
  TransactionTimeGroupViewData,
} from "internal/transaction/service/read/transactionReadModels";

export type TransactionServiceDependencies = {
  accountQueryService: AccountQueryService;
  categoryQueryService: CategoryQueryService;
  currentUserId: string | null;
  ledgerAccessService: LedgerAccessService;
  merchantQueryService: MerchantQueryService;
  transactionIncomeLinkRepository?: TransactionIncomeLinkRepository;
  transactionRepository: TransactionCommandRepository &
    TransactionFilterOptionsRepository &
    TransactionFormRepository &
    TransactionGroupRepository;
};

export interface TransactionService {
  createBalanceAdjustment(
    input: CreateBalanceAdjustmentInput,
  ): Promise<string | void>;
  updateBalanceAdjustment(input: UpdateBalanceAdjustmentInput): Promise<void>;
  canModify(input: {
    ledgerId: string;
    transactionRecordId: string;
  }): Promise<boolean>;
  createNormal(input: CreateNormalTransactionInput): Promise<string | void>;
  createTransfer(input: CreateTransferTransactionInput): Promise<string | void>;
  getEditView(
    currentLedger: CurrentLedger,
    transactionRecordId: string,
  ): Promise<EditTransactionView | null>;
  /** 编辑记账页（#962）：选项与新增记账一致。 */
  getEditEntryView(
    currentLedger: CurrentLedger,
    transactionRecordId: string,
  ): Promise<EditTransactionEntryView | null>;
  getFilterOptions(
    currentLedger: CurrentLedger,
  ): Promise<TransactionFilterOptions>;
  getGroupItems(
    currentLedger: CurrentLedger,
    groupBy: TransactionGroupBy,
    groupKey: string,
    offset: number,
    filters?: TransactionFilters,
  ): Promise<TransactionMonthPage>;
  getGroupPage(
    currentLedger: CurrentLedger,
    groupBy: TransactionGroupBy,
    offset: number,
    filters?: TransactionFilters,
  ): Promise<TransactionGroupPage>;
  getGroupView(
    currentLedger: CurrentLedger,
    groupBy?: TransactionGroupBy,
    filters?: TransactionFilters,
  ): Promise<TransactionTimeGroupViewData>;
  getLinkCandidatePage(
    currentLedger: CurrentLedger,
    kind: "refund" | "reimbursement",
    input: TransactionLinkCandidatePageInput,
  ): Promise<TransactionLinkCandidatePage>;
  /** 消费详情页（#1502 商家、#1528 分类 / 账户）：累计与所选年份每月的收支。 */
  getSpendingSummary(
    currentLedger: CurrentLedger,
    subject: SpendingSubject,
    year?: number,
  ): Promise<SpendingSummary>;
  /** 消费详情页排行（#1528）：累计按小分类、按商家的收支。 */
  getSpendingRanking(
    currentLedger: CurrentLedger,
    subject: SpendingSubject,
  ): Promise<SpendingRanking>;
  /** 明细筛选 / 搜索结果里各商家的合计（#1502）。 */
  getMerchantSpendingTotals(
    currentLedger: CurrentLedger,
    filters: TransactionFilters,
    query?: string,
  ): Promise<MerchantSpendingTotal[]>;
  getNewView(currentLedger: CurrentLedger): Promise<NewTransactionView>;
  /** 明细搜索（#1275）：与明细列表一样按月份分组。 */
  getSearchView(
    currentLedger: CurrentLedger,
    rawQuery: string,
  ): Promise<TransactionSearchView>;
  getSearchGroupPage(
    currentLedger: CurrentLedger,
    rawQuery: string,
    offset: number,
  ): Promise<TransactionGroupPage>;
  getSearchGroupItems(
    currentLedger: CurrentLedger,
    rawQuery: string,
    monthKey: string,
    offset: number,
  ): Promise<TransactionMonthPage>;
  updateNormal(input: UpdateNormalTransactionInput): Promise<void>;
  updateTransfer(input: UpdateTransferTransactionInput): Promise<void>;
  void(input: { ledgerId: string; transactionRecordId: string }): Promise<void>;
  /**
   * 批量删除（#1327）：能删的照删。成员只能删自己记的记录，
   * 其余（有退款 / 报销关联、账户已归档、已不存在）跳过并计数。
   */
  voidMany(input: {
    ledgerId: string;
    transactionRecordIds: string[];
  }): Promise<TransactionBatchVoidSummary>;
}

function permissionError(): AuthorizationError {
  return new AuthorizationError(
    transactionErrorCodes.permissionDenied,
    transactionAccessErrorMessages.permissionDenied,
  );
}

function operationError(error: unknown, fallbackCode: string): never {
  if (error instanceof RepositoryError) {
    throw new RepositoryError(
      fallbackCode,
      transactionAccessErrorMessages.operationFailed,
    );
  }
  throw error;
}

/**
 * Transaction UseCase。成员资格、角色与创建者权限均在 Service 独立校验，
 * 不依赖 Router middleware 或数据库 RPC 的隐式权限检查。
 */
export function createTransactionService({
  accountQueryService,
  categoryQueryService,
  currentUserId,
  ledgerAccessService,
  merchantQueryService,
  transactionIncomeLinkRepository,
  transactionRepository,
}: TransactionServiceDependencies): TransactionService {
  const readAccessDependencies: TransactionReadAccessDependencies<
    TransactionCommandRepository &
      TransactionFilterOptionsRepository &
      TransactionFormRepository &
      TransactionGroupRepository
  > = {
    accountQueryService,
    categoryQueryService,
    currentUserId,
    ledgerAccessService,
    merchantQueryService,
    transactionRepository,
  };

  async function requireWritePermission(ledgerId: string) {
    const userId = requireTransactionUserId(currentUserId);
    const role = await requireActiveLedgerMemberRole(ledgerAccessService, {
      ledgerId,
      userId,
    });
    if (!canWriteTransaction(role)) throw permissionError();
    return { role, userId };
  }

  const requireReadLedger = (currentLedger: CurrentLedger) =>
    requireTransactionReadLedger(readAccessDependencies, currentLedger);

  const getReadDependencies = () => ({
    ...getTransactionReadDependencies(readAccessDependencies),
    transactionIncomeLinkRepository,
  });

  async function requireModificationPermission(
    ledgerId: string,
    transactionRecordId: string,
  ) {
    const { role, userId } = await requireWritePermission(ledgerId);
    const record = await transactionRepository.findActiveRecord(
      ledgerId,
      transactionRecordId,
    );
    if (!record) {
      throw new NotFoundError(
        transactionErrorCodes.updateInvalid,
        transactionAccessErrorMessages.recordNotFound,
      );
    }
    if (
      !canModifyTransaction({
        createdBy: record.created_by ?? null,
        role,
        userId,
      })
    ) {
      throw permissionError();
    }
    return record;
  }

  async function validateSpecialStatuses(input: {
    items: CreateNormalTransactionInput["items"];
    ledgerId: string;
  }) {
    const hasSpecialStatusInput = input.items.some(
      (item) =>
        (item.specialStatus !== undefined && item.specialStatus !== null) ||
        Boolean(item.reimbursementItemId) ||
        Boolean(item.refundedItemId) ||
        item.manuallySettled === true,
    );
    if (
      hasSpecialStatusInput &&
      !(await transactionRepository.isSpecialStatusEnabled(input.ledgerId))
    ) {
      throw new ValidationError(
        transactionErrorCodes.specialStatusInvalid,
        transactionSpecialStatusErrorMessages.disabled,
      );
    }

    if (
      input.items.some(
        (item) =>
          item.specialStatus === "reimbursed" ||
          item.specialStatus === "reimbursementSurplus",
      )
    ) {
      throw new ValidationError(
        transactionErrorCodes.specialStatusInvalid,
        transactionSpecialStatusErrorMessages.derivedStatusForbidden,
      );
    }
    const categoryIds = [
      ...new Set(input.items.map((item) => item.categoryId)),
    ];

    const categories = await categoryQueryService.findSummariesByIds({
      categoryIds,
      ledgerId: input.ledgerId,
      userId: requireTransactionUserId(currentUserId),
    });
    const categoryById = new Map(
      categories.map((category) => [category.id, category]),
    );

    for (const item of input.items) {
      const categoryType = categoryById.get(item.categoryId)?.type;
      if (
        item.specialStatus === "pendingReimbursement" &&
        categoryType !== "expense"
      ) {
        throw new ValidationError(
          transactionErrorCodes.specialStatusInvalid,
          transactionSpecialStatusErrorMessages.pendingReimbursementExpenseOnly,
        );
      }
      const hasReimbursementLink = Boolean(item.reimbursementItemId);
      const hasRefundLink = Boolean(item.refundedItemId);
      if (
        (hasReimbursementLink || hasRefundLink) &&
        categoryType !== "income"
      ) {
        throw new ValidationError(
          transactionErrorCodes.specialStatusInvalid,
          transactionSpecialStatusErrorMessages.incomeLinkIncomeOnly,
        );
      }
      if (hasReimbursementLink && hasRefundLink) {
        throw new ValidationError(
          transactionErrorCodes.specialStatusInvalid,
          transactionSpecialStatusErrorMessages.incomeLinkConflict,
        );
      }
      const systemKey = categoryById.get(item.categoryId)?.system_key ?? null;
      const requiredSystemKey = hasRefundLink
        ? "refund"
        : hasReimbursementLink
          ? "reimbursement"
          : null;
      if (
        systemKey !== requiredSystemKey &&
        !(
          requiredSystemKey === null &&
          isExpenseSystemItemKey(systemKey) &&
          categoryType === "expense"
        )
      ) {
        throw new ValidationError(
          transactionErrorCodes.incomeLinkCategoryInvalid,
          transactionSpecialStatusErrorMessages.incomeLinkSystemCategoryRequired,
        );
      }
    }
  }

  function requireActiveTransactionAccounts(input: {
    accountIds: string[];
    accountOptions: AccountSummary[];
    existingAccountIds: string[];
  }) {
    const accountIds = [...input.accountIds, ...input.existingAccountIds];

    if (!areAccountIdsAvailable(accountIds, input.accountOptions)) {
      throw new ValidationError(
        transactionErrorCodes.accountInvalid,
        transactionValidationErrorMessages[
          transactionErrorCodes.accountInvalid
        ],
      );
    }
  }

  /**
   * create / update 调用 Repository 前的第二道防线：账户去重、归档、
   * 同币种、多行时全部为支出明细、付款合计 = 支出明细合计，规则与数据库延迟
   * 约束触发器一致（docs/design/issue-834-split-payment.md 3.2）；多行时账本还
   * 必须开启多账户付款（#931，与 replace_transaction_payments 一致）。
   */
  async function requireValidTransactionPayments(input: {
    accountOptions: AccountSummary[];
    items: CreateNormalTransactionInput["items"];
    ledgerId: string;
    payments: TransactionPayment[];
  }) {
    const userId = requireTransactionUserId(currentUserId);
    const categories = await categoryQueryService.findSummariesByIds({
      categoryIds: [...new Set(input.items.map((item) => item.categoryId))],
      ledgerId: input.ledgerId,
      userId,
    });
    const categoryById = new Map(
      categories.map((category) => [category.id, category]),
    );

    const result = validateTransactionPayments({
      accountOptions: input.accountOptions,
      items: input.items.map((item) => ({
        amount: item.amount,
        categoryType: categoryById.get(item.categoryId)?.type ?? null,
        isDiscount: isDiscountSystemKey(
          categoryById.get(item.categoryId)?.system_key,
        ),
      })),
      payments: input.payments,
    });
    if (!result.ok) {
      throw new ValidationError(
        result.error,
        transactionPaymentValidationErrorMessages[result.error],
      );
    }
    // 单账户时无需读取账本开关。
    if (input.payments.length <= 1) return;
    const settingResult = validateMultiAccountPaymentSetting({
      multiAccountPaymentEnabled:
        await transactionRepository.isMultiAccountPaymentEnabled(
          input.ledgerId,
        ),
      paymentCount: input.payments.length,
    });
    if (!settingResult.ok) {
      throw new ValidationError(
        settingResult.error,
        transactionPaymentValidationErrorMessages[settingResult.error],
      );
    }
  }

  return {
    async canModify({ ledgerId, transactionRecordId }) {
      try {
        await requireModificationPermission(ledgerId, transactionRecordId);
        return true;
      } catch (error) {
        if (
          error instanceof AuthorizationError ||
          error instanceof NotFoundError
        ) {
          return false;
        }
        throw error;
      }
    },

    async createNormal(input) {
      await requireWritePermission(input.ledgerId);
      await validateSpecialStatuses(input);
      const accountOptions = await accountQueryService.listTransactionOptions({
        ledgerId: input.ledgerId,
        userId: requireTransactionUserId(currentUserId),
      });
      await requireValidTransactionPayments({
        accountOptions,
        items: input.items,
        ledgerId: input.ledgerId,
        payments: input.payments,
      });
      try {
        return await transactionRepository.createNormal(input);
      } catch (error) {
        operationError(error, transactionErrorCodes.createFailed);
      }
    },

    async createBalanceAdjustment(input) {
      const { role } = await requireWritePermission(input.ledgerId);
      if (!canManageMasterData(role)) throw permissionError();
      const parsed = createBalanceAdjustmentSchema.safeParse(input);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        const code =
          issue.path[0] === "signedDelta"
            ? transactionErrorCodes.amountInvalid
            : issue.path[0] === "note"
              ? transactionErrorCodes.noteTooLong
              : issue.path[0] === "transactionAt"
                ? transactionErrorCodes.dateInvalid
                : transactionErrorCodes.accountInvalid;
        throw new ValidationError(code, issue.message);
      }
      try {
        return await transactionRepository.createBalanceAdjustment(parsed.data);
      } catch (error) {
        operationError(error, transactionErrorCodes.createFailed);
      }
    },

    async createTransfer(input) {
      await requireWritePermission(input.ledgerId);
      try {
        return await transactionRepository.createTransfer(input);
      } catch (error) {
        operationError(error, transactionErrorCodes.createFailed);
      }
    },

    async getEditView(currentLedger, transactionRecordId) {
      return getEditTransactionView(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        transactionRecordId,
      );
    },

    async getEditEntryView(currentLedger, transactionRecordId) {
      return getEditTransactionEntryView(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        transactionRecordId,
      );
    },

    async getFilterOptions(currentLedger) {
      return loadTransactionFilterOptions(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
      );
    },

    async getGroupItems(
      currentLedger,
      groupBy,
      groupKey,
      offset,
      filters = defaultTransactionFilters,
    ) {
      return loadStep4TransactionGroupItems(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        groupBy,
        groupKey,
        offset,
        filters,
      );
    },

    async getGroupPage(
      currentLedger,
      groupBy,
      offset,
      filters = defaultTransactionFilters,
    ) {
      return loadStep4TransactionGroupPage(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        groupBy,
        offset,
        filters,
      );
    },

    async getGroupView(
      currentLedger,
      groupBy = "month",
      filters = defaultTransactionFilters,
    ) {
      return loadStep4TransactionGroupView(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        groupBy,
        filters,
      );
    },

    async getSpendingSummary(currentLedger, subject, year) {
      return loadSpendingSummary(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        subject,
        year,
      );
    },

    async getSpendingRanking(currentLedger, subject) {
      return loadSpendingRanking(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        subject,
      );
    },

    async getMerchantSpendingTotals(currentLedger, filters, query) {
      return loadMerchantSpendingTotals(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        filters,
        query,
      );
    },

    async getNewView(currentLedger) {
      return getNewTransactionView(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
      );
    },

    async getLinkCandidatePage(currentLedger, kind, rawInput) {
      const ledger = await requireReadLedger(currentLedger);
      const parsed =
        transactionLinkCandidatePageInputSchema.safeParse(rawInput);
      if (!parsed.success)
        throw new ValidationError(
          transactionErrorCodes.updateInvalid,
          transactionWriteErrorMessages.inputInvalid,
        );
      const input = parsed.data;
      const filters: TransactionFilters = {
        recordType: "refundableExpense",
        ...(kind === "reimbursement"
          ? {
              specialStatuses: [
                "pendingReimbursement",
                "reimbursed",
                "reimbursementSurplus",
              ],
            }
          : {}),
      };
      const page = await loadFilteredTransactionPage(
        getReadDependencies(),
        ledger,
        {
          scope: "candidates",
          linkKind: kind,
          offset: input.offset ?? 0,
          query: normalizeTransactionSearchQuery(input.query ?? ""),
          month: input.month,
          merchantPriorityId: kind === "refund" ? input.merchantId : undefined,
          historyMerchantId: input.merchantId,
          settled: input.settled,
          specialStatuses:
            kind === "reimbursement"
              ? ["pendingReimbursement", "reimbursed", "reimbursementSurplus"]
              : undefined,
        },
        filters,
      );
      const candidatesById = new Map(
        toTransactionLinkCandidates(page.items).map((candidate) => [
          candidate.id,
          candidate,
        ]),
      );
      return {
        items: page.entries.flatMap((entry) => {
          const candidate = entry.itemId
            ? candidatesById.get(entry.itemId)
            : undefined;
          return candidate
            ? [
                {
                  ...candidate,
                  note:
                    entry.note !== undefined
                      ? entry.note
                      : (candidate.note ?? null),
                },
              ]
            : [];
        }),
        nextOffset: page.nextOffset,
        settledCount: page.settledCount,
        ...(page.historyMerchantIds
          ? { historyMerchantIds: page.historyMerchantIds }
          : {}),
        ...(page.historyMerchantNames
          ? { historyMerchantNames: page.historyMerchantNames }
          : {}),
        ...(page.groupCounts ? { groupCounts: page.groupCounts } : {}),
      };
    },

    async getSearchView(currentLedger, rawQuery) {
      const query = normalizeTransactionSearchQuery(rawQuery);
      if (!query) return emptyTransactionSearchView;
      return loadTransactionSearchView(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        query,
      );
    },

    async getSearchGroupPage(currentLedger, rawQuery, offset) {
      const query = normalizeTransactionSearchQuery(rawQuery);
      if (!query) return { groupBy: "month", groups: [], nextOffset: null };
      return loadTransactionSearchGroupPage(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        query,
        offset,
      );
    },

    async getSearchGroupItems(currentLedger, rawQuery, monthKey, offset) {
      const query = normalizeTransactionSearchQuery(rawQuery);
      if (!query) return { groups: [], nextOffset: null };
      return loadTransactionSearchGroupItems(
        getReadDependencies(),
        await requireReadLedger(currentLedger),
        query,
        monthKey,
        offset,
      );
    },

    async updateNormal(input) {
      await requireModificationPermission(
        input.ledgerId,
        input.transactionRecordId,
      );
      await validateSpecialStatuses(input);
      const accountOptions = await accountQueryService.listTransactionOptions({
        ledgerId: input.ledgerId,
        userId: requireTransactionUserId(currentUserId),
      });
      await requireValidTransactionPayments({
        accountOptions,
        items: input.items,
        ledgerId: input.ledgerId,
        payments: input.payments,
      });
      const existingPayments = await transactionRepository.listPayments(
        input.ledgerId,
        [input.transactionRecordId],
      );
      requireActiveTransactionAccounts({
        accountIds: input.payments.map((payment) => payment.accountId),
        accountOptions,
        existingAccountIds: existingPayments.map(
          (payment) => payment.account_id,
        ),
      });
      try {
        await transactionRepository.updateNormal(input);
      } catch (error) {
        operationError(error, transactionErrorCodes.updateFailed);
      }
    },

    async updateBalanceAdjustment(input) {
      const record = await requireModificationPermission(
        input.ledgerId,
        input.transactionRecordId,
      );
      const { ledgerId, ...fields } = input;
      const parsed = updateBalanceAdjustmentRequestSchema.safeParse(fields);
      if (!parsed.success)
        throw new ValidationError(
          transactionErrorCodes.updateInvalid,
          parsed.error.issues[0].message,
        );
      if (record.type !== "balance_adjustment")
        throw new ValidationError(
          transactionErrorCodes.updateInvalid,
          balanceAdjustmentErrorMessages.invalid,
        );
      await transactionRepository.updateBalanceAdjustment({
        ledgerId,
        ...parsed.data,
      });
    },
    async updateTransfer(input) {
      await requireModificationPermission(
        input.ledgerId,
        input.transactionRecordId,
      );
      const existingItems = await transactionRepository.listItems(
        input.ledgerId,
        [input.transactionRecordId],
      );
      const accountOptions = await accountQueryService.listTransactionOptions({
        ledgerId: input.ledgerId,
        userId: requireTransactionUserId(currentUserId),
      });
      requireActiveTransactionAccounts({
        accountIds: [input.accountId, input.transferTargetAccountId],
        accountOptions,
        existingAccountIds: existingItems.map(requireItemAccountId),
      });
      try {
        await transactionRepository.updateTransfer(input);
      } catch (error) {
        operationError(error, transactionErrorCodes.updateFailed);
      }
    },

    async void({ ledgerId, transactionRecordId }) {
      const record = await requireModificationPermission(
        ledgerId,
        transactionRecordId,
      );
      if (record.type === "balance_adjustment") {
        const [items, accounts] = await Promise.all([
          transactionRepository.listItems(ledgerId, [transactionRecordId]),
          accountQueryService.listTransactionOptions({
            ledgerId,
            userId: requireTransactionUserId(currentUserId),
          }),
        ]);
        if (
          !areAccountIdsAvailable(items.map(requireItemAccountId), accounts)
        ) {
          throw new ValidationError(
            transactionErrorCodes.balanceAdjustmentAccountArchived,
            balanceAdjustmentErrorMessages.archivedAccount,
          );
        }
      }
      try {
        await transactionRepository.void(ledgerId, transactionRecordId);
      } catch (error) {
        operationError(error, transactionErrorCodes.voidFailed);
      }
    },

    async voidMany({ ledgerId, transactionRecordIds }) {
      const { role, userId } = await requireWritePermission(ledgerId);
      const records = await transactionRepository.listActiveRecordCreators(
        ledgerId,
        transactionRecordIds,
      );
      const permittedIds = records
        .filter((record) =>
          canModifyTransaction({
            createdBy: record.created_by ?? null,
            role,
            userId,
          }),
        )
        .map((record) => record.id);
      const activeIds = new Set(records.map((record) => record.id));
      const summary: TransactionBatchVoidSummary = {
        deletedCount: 0,
        removedIds: transactionRecordIds.filter((id) => !activeIds.has(id)),
        skipped: {
          accountArchived: 0,
          forbidden: records.length - permittedIds.length,
          linked: 0,
          notFound: transactionRecordIds.length - records.length,
        },
      };
      if (permittedIds.length === 0) return summary;

      let outcomes: Awaited<ReturnType<typeof transactionRepository.voidMany>>;
      try {
        outcomes = await transactionRepository.voidMany(ledgerId, permittedIds);
      } catch (error) {
        operationError(error, transactionErrorCodes.voidFailed);
      }
      for (const { outcome, record_id } of outcomes) {
        if (outcome === "deleted") {
          summary.deletedCount += 1;
          summary.removedIds.push(record_id);
        } else if (outcome === "linked") summary.skipped.linked += 1;
        else if (outcome === "account_archived") {
          summary.skipped.accountArchived += 1;
        } else {
          summary.skipped.notFound += 1;
          summary.removedIds.push(record_id);
        }
      }
      return summary;
    },
  };
}
