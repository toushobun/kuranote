import { z } from "zod";
import type { Logger } from "internal/shared/logging/logger";
import {
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";
import type {
  AppUserSummaryDbRow,
  CategorySummaryDbRow,
  LedgerMemberDisplaySettingDbRow,
  TransactionItemDbRow,
  TransactionPaymentDbRow,
  TransactionRecordDbRow,
} from "internal/db-types";
import type { TransactionBatchVoidOutcome } from "internal/transaction/entity/transactionBatchVoid";
import type { TransactionPayment } from "internal/transaction/entity/transactionPayment";
import {
  transactionAccessErrorMessages,
  transactionErrorCodes,
  transactionLoadErrorMessages,
  transactionWriteErrorMessages,
  type TransactionServiceErrorCode,
} from "internal/transaction/errors";
import type {
  TransactionFilterRecordType,
  TransactionGroupBy,
} from "internal/transaction/entity/transactionGrouping";
import type { TransactionImportSource } from "internal/transaction/entity/transactionReadModels";
import type { TransactionSpecialStatusFilterValue } from "internal/transaction/entity/transactionSpecialStatus";
import type { TransactionType } from "internal/transaction/entity/transactionType";
import {
  toTransactionSpecialStatusStorageValue,
  type TransactionSpecialStatus,
} from "internal/transaction/entity/transactionSpecialStatus";
import type {
  CreateBalanceAdjustmentInput,
  UpdateBalanceAdjustmentInput,
} from "internal/transaction/schema";
import { balanceAdjustmentErrorMessages } from "internal/transaction/errors";
import { findRpcErrorCode } from "internal/transaction/repository/rpcError";
import { toTransactionItemRpcPayload } from "internal/transaction/util/transactionItemRpcPayload";
import { toTransactionPaymentRpcPayload } from "internal/transaction/util/transactionPaymentRpcPayload";
import { isThemeColorKey } from "theme/themeColorTokens";
import { chunkArray } from "utils/collections";
import { loadTransactionRecordLedgerRates } from "./transactionRecordRateRepository";
import {
  fillGroupSummaryLabels,
  isCategoryGroupBy,
} from "internal/transaction/util/groupSummaryLabels";
import { isUuid } from "utils/formData";

/** 单次 `in.(...)` 查询最多携带的记录 id 数：36 位 uuid × 100 ≈ 4KB，远低于网关 URL 上限。 */
const itemQueryRecordIdChunkSize = 100;

export type TransactionItemInput = {
  amount: number;
  categoryId: string;
  id?: string;
  refundedItemId?: string;
  reimbursementItemId?: string;
  specialStatus?: TransactionSpecialStatus | null;
  manuallySettled?: boolean;
  note?: string | null;
};

type TransactionItemRepositoryRow = Omit<
  TransactionItemDbRow,
  | "amount"
  | "balance_delta"
  | "business_net_amount"
  | "refunded_amount"
  | "reimbursement_amount"
  | "remaining_offset_amount"
> & {
  amount: number | string;
  balance_delta?: number | string | null;
  business_net_amount?: number | string | null;
  refunded_amount?: number | string | null;
  reimbursement_amount?: number | string | null;
  remaining_offset_amount?: number | string | null;
};

type TransactionPaymentRepositoryRow = Omit<
  TransactionPaymentDbRow,
  "amount" | "balance_delta"
> & {
  amount: number | string;
  balance_delta: number | string;
};

export type CreateNormalTransactionInput = {
  attachmentIds?: string[];
  items: TransactionItemInput[];
  ledgerId: string;
  merchantId: string | null;
  note: string | null;
  payments: TransactionPayment[];
  transactionAt: string;
  type: TransactionType;
};

export type CreateTransferTransactionInput = {
  accountId: string;
  ledgerId: string;
  note: string | null;
  transactionAt: string;
  transferAmount: number;
  transferTargetAmount?: number | null;
  transferFeeAmount?: number | null;
  transferTargetAccountId: string;
};

export type UpdateNormalTransactionInput = CreateNormalTransactionInput & {
  transactionRecordId: string;
};

export type UpdateTransferTransactionInput = CreateTransferTransactionInput & {
  transactionRecordId: string;
};

export type TransactionDashboardSummaryItem = Pick<
  TransactionItemDbRow,
  "amount" | "business_net_amount" | "category_id" | "transaction_record_id"
>;

type TransactionDashboardSummaryRepositoryRow = Omit<
  TransactionDashboardSummaryItem,
  "amount" | "business_net_amount"
> & {
  amount: number | string;
  business_net_amount?: number | string | null;
};

export type TransactionDashboardCategory = Pick<
  CategorySummaryDbRow,
  "id" | "type"
>;

export type TransactionDashboardMonthSource = {
  records: {
    id: string;
    ledger_rate: number | string | null;
  }[];
  categories: TransactionDashboardCategory[];
  items: TransactionDashboardSummaryItem[];
};

export type TransactionRecordQuery = {
  includeAttachmentCount?: boolean;
  dateEnd?: string;
  dateStart?: string;
  groupKeyPushDown?: { groupBy: TransactionGroupBy; groupKey: string };
  ledgerId: string;
  limit?: number;
  memberId?: string;
  merchantId?: string;
  offset?: number;
  recordIds?: string[];
  recordType: TransactionFilterRecordType | "normal";
  recordTypes?: ("normal" | "transfer" | "balance_adjustment")[];
};

/** 数据库返回的分组汇总：兜底名称、特殊状态名为 null，由 fillGroupSummaryLabels 补上（#1148）。 */
type RawTransactionGroupSummaryRow = Omit<
  TransactionGroupSummaryRow,
  "group_label"
> & {
  group_label: string | null;
};

export type TransactionGroupSummaryRow = {
  group_currency?: string | null;
  missing_rate_count?: number | null;
  balance: number | string | null;
  expense: number | string | null;
  group_id: string;
  group_key: string;
  group_label: string;
  income: number | string | null;
  latest_transaction_at: string;
  shared_payment_record_count: number | string | null;
  shared_payment_record_total_amount: number | string | null;
  transaction_count: number | string | null;
};

export interface TransactionCommandRepository {
  updateBalanceAdjustment(input: UpdateBalanceAdjustmentInput): Promise<void>;
  createNormal(input: CreateNormalTransactionInput): Promise<string | void>;
  createTransfer(input: CreateTransferTransactionInput): Promise<string | void>;
  createBalanceAdjustment(
    input: CreateBalanceAdjustmentInput,
  ): Promise<string | void>;
  isMultiAccountPaymentEnabled(ledgerId: string): Promise<boolean>;
  isSpecialStatusEnabled(ledgerId: string): Promise<boolean>;
  findActiveRecord(
    ledgerId: string,
    transactionRecordId: string,
  ): Promise<TransactionRecordDbRow | null>;
  updateNormal(input: UpdateNormalTransactionInput): Promise<void>;
  updateTransfer(input: UpdateTransferTransactionInput): Promise<void>;
  void(ledgerId: string, transactionRecordId: string): Promise<void>;
  /** 批量删除前确认权限：还没删除的记录及其记录人。 */
  listActiveRecordCreators(
    ledgerId: string,
    transactionRecordIds: string[],
  ): Promise<{ created_by: string | null; id: string }[]>;
  voidMany(
    ledgerId: string,
    transactionRecordIds: string[],
  ): Promise<{ outcome: TransactionBatchVoidOutcome; record_id: string }[]>;
}

export type FilteredTransactionPageInput = {
  ledgerId: string;
  scope: "candidates" | "records";
  query: string;
  offset: number;
  linkKind?: "refund" | "reimbursement";
  merchantPriorityId?: string;
  historyMerchantId?: string;
  month?: string | null;
  specialStatuses?: TransactionSpecialStatusFilterValue[];
  settled?: boolean;
};

export type FilteredTransactionPageResult = {
  entries: { recordId: string; itemId: string | null; note?: string | null }[];
  nextOffset: number | null;
  settledCount: number;
  historyMerchantIds?: string[];
  historyMerchantNames?: string[];
  groupCounts?: {
    history: number;
    sameMerchant: number;
    other: number;
    partial: number;
  };
  totalCount: number;
};

const filteredPageResultSchema = z.object({
  entries: z.array(
    z.object({
      recordId: z.string().uuid(),
      itemId: z.string().uuid().nullable(),
      note: z.string().nullable().optional(),
    }),
  ),
  historyMerchantIds: z.array(z.string().uuid()).optional(),
  historyMerchantNames: z.array(z.string()).optional(),
  groupCounts: z
    .object({
      history: z.number().int().nonnegative(),
      sameMerchant: z.number().int().nonnegative(),
      other: z.number().int().nonnegative(),
      partial: z.number().int().nonnegative(),
    })
    .optional(),
  nextOffset: z.number().int().nonnegative().nullable(),
  settledCount: z.number().int().nonnegative(),
  totalCount: z.number().int().nonnegative(),
});

export interface TransactionContextRepository {
  /** 普通记录的照片张数；没有照片的记录不在结果里。 */
  loadAttachmentCounts(
    ledgerId: string,
    recordIds: string[],
  ): Promise<Map<string, number>>;
  /** 从 SQL 汇率视图批量加载，必须明确处理缺失汇率。 */
  loadRecordRates(
    ledgerId: string,
    recordIds: string[],
  ): Promise<
    {
      record_id: string;
      record_currency: string | null;
      ledger_rate: number | string | null;
    }[]
  >;
  loadFilteredPage(
    input: FilteredTransactionPageInput,
  ): Promise<FilteredTransactionPageResult>;
  findUserSummaries(
    ledgerId: string,
    userIds: string[],
  ): Promise<AppUserSummaryDbRow[]>;
  listItems(
    ledgerId: string,
    transactionRecordIds: string[],
    page?: { offset: number; limit: number },
  ): Promise<TransactionItemDbRow[]>;
  listPayments(
    ledgerId: string,
    transactionRecordIds: string[],
    page?: { offset: number; limit: number },
  ): Promise<TransactionPaymentDbRow[]>;
  listRecords(input: TransactionRecordQuery): Promise<TransactionRecordDbRow[]>;
}

export interface TransactionFormRepository {
  /** 记录已保存的小票照片张数；编辑页据此决定是否读取照片。 */
  countAttachments(
    ledgerId: string,
    transactionRecordId: string,
  ): Promise<number>;
  findActiveRecord(
    ledgerId: string,
    transactionRecordId: string,
  ): Promise<TransactionRecordDbRow | null>;
  /** 导入的记录返回来源（Excel / 随手记），亲手记的返回 null。 */
  findImportSource(
    ledgerId: string,
    transactionRecordId: string,
  ): Promise<TransactionImportSource | null>;
  findUserSummaries(
    ledgerId: string,
    userIds: string[],
  ): Promise<AppUserSummaryDbRow[]>;
  listActiveMemberIds(ledgerId: string): Promise<string[]>;
  listItems(
    ledgerId: string,
    transactionRecordIds: string[],
    page?: { offset: number; limit: number },
  ): Promise<TransactionItemDbRow[]>;
  listPayments(
    ledgerId: string,
    transactionRecordIds: string[],
    page?: { offset: number; limit: number },
  ): Promise<TransactionPaymentDbRow[]>;
}

export interface TransactionFilterOptionsRepository {
  findUserSummaries(
    ledgerId: string,
    userIds: string[],
  ): Promise<AppUserSummaryDbRow[]>;
  listActiveMemberIds(ledgerId: string): Promise<string[]>;
}

export interface TransactionDashboardRepository extends TransactionContextRepository {
  loadDashboardMonthSource(input: {
    dateEnd: string;
    dateStart: string;
    ledgerId: string;
  }): Promise<TransactionDashboardMonthSource>;
}

export interface TransactionGroupRepository extends TransactionContextRepository {
  loadGroupSummaries(input: {
    accountId?: string;
    categoryId?: string;
    dateEnd?: string;
    dateStart?: string;
    groupBy: TransactionGroupBy;
    holderId?: string;
    ledgerId: string;
    limit: number;
    memberId?: string;
    merchantId?: string;
    offset: number;
    parentCategoryId?: string;
    /** 明细搜索（#1275）：只汇总命中搜索词的记录。 */
    query?: string;
    recordType: TransactionFilterRecordType;
    specialStatuses?: TransactionSpecialStatusFilterValue[];
  }): Promise<TransactionGroupSummaryRow[]>;
}

export interface SupabaseTransactionRepository
  extends
    TransactionCommandRepository,
    TransactionDashboardRepository,
    TransactionFilterOptionsRepository,
    TransactionFormRepository,
    TransactionGroupRepository {}

type RpcError = {
  code?: string | null;
  details?: string | null;
  message?: string | null;
};

const transactionRpcErrorCodes = [
  transactionErrorCodes.balanceAdjustmentAccountArchived,
  "note_too_long",
  "not_authenticated",
  "ledger_forbidden",
  transactionErrorCodes.permissionDenied,
  "transaction_not_found",
  "transaction_type_invalid",
  "transaction_at_invalid",
  "items_invalid",
  transactionErrorCodes.accountInvalid,
  transactionErrorCodes.amountInvalid,
  transactionErrorCodes.transferFeeAmountInvalid,
  transactionErrorCodes.categoryInvalid,
  transactionErrorCodes.merchantInvalid,
  "transfer_account_invalid",
  "from_account_invalid",
  "to_account_invalid",
  "reimbursement_item_invalid",
  "reimbursement_income_invalid",
  "income_link_category_invalid",
  "income_link_conflict",
  "refunded_item_invalid",
  "refund_allocation_invalid",
  "link_exchange_rate_missing",
  "income_links_create_only",
  "linked_transaction_edit_forbidden",
  "reimbursement_link_exists",
  transactionErrorCodes.paymentAccountDuplicate,
  transactionErrorCodes.paymentAmountRequired,
  transactionErrorCodes.paymentCurrencyMismatch,
  transactionErrorCodes.paymentMultiAccountDisabled,
  transactionErrorCodes.paymentMultiAccountNotAllowed,
  transactionErrorCodes.paymentTotalMismatch,
] as const;

export function createSupabaseTransactionRepository(
  supabase: AuthenticatedSupabaseClient,
  logger: Logger,
): SupabaseTransactionRepository {
  /** 分组里的系统分类（id → system_key），名称按界面语言显示（#1148）。 */
  async function loadSystemCategoryKeys(
    ledgerId: string,
    categoryIds: string[],
  ) {
    const keys = new Map<string, string>();
    // 缺分类的组键不是 uuid，不能拿去查。
    const ids = categoryIds.filter(isUuid);
    if (ids.length === 0) return keys;
    const { data, error } = await supabase
      .from("category")
      .select("id, system_key")
      .eq("ledger_id", ledgerId)
      .in("id", ids)
      .not("system_key", "is", null);
    if (error) {
      logger.error("[transaction] failed to load group system categories", {
        databaseCode: error.code,
        ledgerId,
      });
      throw toRepositoryError(
        "transaction_group_summaries_load_failed",
        transactionLoadErrorMessages.groupSummariesLoadFailed,
      );
    }
    for (const row of data ?? []) {
      if (row.system_key) keys.set(row.id, row.system_key);
    }
    return keys;
  }

  /** 读取账本功能开关（特殊状态 / 多账户付款），账本不存在时视为未开启。 */
  async function loadLedgerFeatureEnabled(input: {
    column:
      | "multi_account_payment_enabled"
      | "transaction_item_special_status_enabled";
    errorCode: string;
    errorMessage: string;
    ledgerId: string;
    logMessage: string;
  }) {
    const { data, error } = await supabase
      .from("ledger")
      .select(input.column)
      .eq("id", input.ledgerId)
      .maybeSingle();
    if (error) {
      logger.error(input.logMessage, {
        databaseCode: error.code,
        ledgerId: input.ledgerId,
      });
      throw toRepositoryError(input.errorCode, input.errorMessage);
    }
    return Boolean(
      (data as Record<string, boolean | null> | null)?.[input.column],
    );
  }

  function throwRpcError(
    operation: string,
    fallbackCode: TransactionServiceErrorCode,
    error: RpcError,
    fields: Record<string, unknown>,
  ): never {
    const rpcErrorCode = findRpcErrorCode(
      error.details,
      transactionRpcErrorCodes,
    );

    logger.error(`[transaction] ${operation}`, {
      ...fields,
      databaseCode: error.code,
      databaseDetails: error.details,
      databaseMessage: error.message,
    });

    if (rpcErrorCode === "not_authenticated" || error.code === "28000") {
      throw new AuthenticationError(
        "auth_required",
        transactionAccessErrorMessages.authRequired,
      );
    }

    if (
      rpcErrorCode === "ledger_forbidden" ||
      rpcErrorCode === transactionErrorCodes.permissionDenied ||
      error.code === "42501"
    ) {
      throw new AuthorizationError(
        transactionErrorCodes.permissionDenied,
        transactionAccessErrorMessages.permissionDenied,
      );
    }

    if (
      rpcErrorCode === transactionErrorCodes.balanceAdjustmentAccountArchived
    ) {
      throw new ValidationError(
        rpcErrorCode,
        balanceAdjustmentErrorMessages.archivedAccount,
      );
    }
    if (rpcErrorCode === "note_too_long") {
      throw new ValidationError(
        rpcErrorCode,
        balanceAdjustmentErrorMessages.noteTooLong,
      );
    }
    if (rpcErrorCode === "transaction_not_found") {
      throw new NotFoundError(
        "transaction_not_found",
        transactionAccessErrorMessages.recordNotFound,
      );
    }

    if (
      rpcErrorCode === transactionErrorCodes.accountInvalid ||
      rpcErrorCode === "transfer_account_invalid" ||
      rpcErrorCode === "from_account_invalid" ||
      rpcErrorCode === "to_account_invalid"
    ) {
      throw new ValidationError(
        transactionErrorCodes.accountInvalid,
        transactionWriteErrorMessages.accountInvalid,
      );
    }

    if (rpcErrorCode === transactionErrorCodes.merchantInvalid) {
      throw new ValidationError(
        transactionErrorCodes.merchantInvalid,
        transactionWriteErrorMessages.merchantInvalid,
      );
    }

    if (rpcErrorCode === transactionErrorCodes.categoryInvalid) {
      throw new ValidationError(
        transactionErrorCodes.categoryInvalid,
        transactionWriteErrorMessages.categoryInvalid,
      );
    }

    if (rpcErrorCode === transactionErrorCodes.transferFeeAmountInvalid) {
      throw new ValidationError(
        rpcErrorCode,
        transactionWriteErrorMessages.transferFeeAmountInvalid,
      );
    }

    if (rpcErrorCode === transactionErrorCodes.amountInvalid) {
      throw new ValidationError(
        transactionErrorCodes.amountInvalid,
        transactionWriteErrorMessages.amountInvalid,
      );
    }

    if (rpcErrorCode === "transaction_type_invalid") {
      throw new ValidationError(
        transactionErrorCodes.typeInvalid,
        transactionWriteErrorMessages.typeInvalid,
      );
    }

    if (rpcErrorCode === "transaction_at_invalid") {
      throw new ValidationError(
        transactionErrorCodes.dateInvalid,
        transactionWriteErrorMessages.dateInvalid,
      );
    }

    if (rpcErrorCode === "items_invalid") {
      throw new ValidationError(
        "items_invalid",
        transactionWriteErrorMessages.itemsInvalid,
      );
    }

    if (
      rpcErrorCode === "reimbursement_item_invalid" ||
      rpcErrorCode === "reimbursement_income_invalid"
    ) {
      throw new ConflictError(
        transactionErrorCodes.reimbursementLinkInvalid,
        transactionWriteErrorMessages.reimbursementItemUnavailable,
      );
    }

    if (rpcErrorCode === "refund_allocation_invalid") {
      throw new ValidationError(
        transactionErrorCodes.refundLinkInvalid,
        transactionWriteErrorMessages.refundAllocationInvalid,
      );
    }

    if (rpcErrorCode === "refunded_item_invalid") {
      throw new ValidationError(
        transactionErrorCodes.refundLinkInvalid,
        transactionWriteErrorMessages.refundedItemInvalid,
      );
    }

    if (rpcErrorCode === "link_exchange_rate_missing") {
      throw new ValidationError(
        transactionErrorCodes.refundLinkInvalid,
        transactionWriteErrorMessages.linkExchangeRateMissing,
      );
    }

    if (rpcErrorCode === "income_link_category_invalid") {
      throw new ValidationError(
        transactionErrorCodes.incomeLinkCategoryInvalid,
        transactionWriteErrorMessages.incomeLinkCategoryInvalid,
      );
    }

    if (rpcErrorCode === "income_link_conflict") {
      throw new ValidationError(
        transactionErrorCodes.incomeLinkConflict,
        transactionWriteErrorMessages.incomeLinkConflict,
      );
    }

    if (rpcErrorCode === "income_links_create_only") {
      throw new ValidationError(
        transactionErrorCodes.updateInvalid,
        transactionWriteErrorMessages.incomeLinksCreateOnly,
      );
    }

    if (rpcErrorCode === "linked_transaction_edit_forbidden") {
      throw new ConflictError(
        transactionErrorCodes.updateInvalid,
        transactionWriteErrorMessages.linkedEditForbidden,
      );
    }

    if (rpcErrorCode === "reimbursement_link_exists") {
      throw new ConflictError(
        transactionErrorCodes.reimbursementLinkInvalid,
        transactionWriteErrorMessages.reimbursementLinkExists,
      );
    }

    if (rpcErrorCode === transactionErrorCodes.paymentAccountDuplicate) {
      throw new ValidationError(
        rpcErrorCode,
        transactionWriteErrorMessages.paymentAccountDuplicate,
      );
    }

    if (rpcErrorCode === transactionErrorCodes.paymentTotalMismatch) {
      throw new ValidationError(
        rpcErrorCode,
        transactionWriteErrorMessages.paymentTotalMismatch,
      );
    }

    if (rpcErrorCode === transactionErrorCodes.paymentMultiAccountDisabled) {
      throw new ValidationError(
        rpcErrorCode,
        transactionWriteErrorMessages.paymentMultiAccountDisabled,
      );
    }

    if (rpcErrorCode === transactionErrorCodes.paymentMultiAccountNotAllowed) {
      throw new ValidationError(
        rpcErrorCode,
        transactionWriteErrorMessages.paymentMultiAccountNotAllowed,
      );
    }

    if (rpcErrorCode === transactionErrorCodes.paymentCurrencyMismatch) {
      throw new ValidationError(
        rpcErrorCode,
        transactionWriteErrorMessages.paymentCurrencyMismatch,
      );
    }

    if (rpcErrorCode === transactionErrorCodes.paymentAmountRequired) {
      throw new ValidationError(
        rpcErrorCode,
        transactionWriteErrorMessages.paymentAmountRequired,
      );
    }

    if (error.code === "22023") {
      throw new ValidationError(
        rpcErrorCode ?? "transaction_invalid",
        transactionWriteErrorMessages.inputInvalid,
      );
    }

    if (error.code === "23505") {
      throw new ConflictError(
        transactionErrorCodes.refundLinkInvalid,
        transactionWriteErrorMessages.refundLinkDuplicate,
      );
    }

    if (error.code === "23514") {
      throw new ValidationError(
        transactionErrorCodes.refundLinkInvalid,
        transactionWriteErrorMessages.refundLinkConstraintInvalid,
      );
    }

    throw toRepositoryError(
      fallbackCode,
      transactionAccessErrorMessages.operationFailed,
    );
  }

  return {
    async createNormal(input) {
      const { data, error } = await supabase.rpc("create_transaction", {
        p_attachment_ids: input.attachmentIds ?? [],
        p_items: input.items.map(toTransactionItemRpcPayload),
        p_ledger_id: input.ledgerId,
        p_merchant_id: input.merchantId,
        p_note: input.note,
        p_payments: toTransactionPaymentRpcPayload(input.payments),
        p_transaction_at: input.transactionAt,
        p_type: input.type,
      });
      if (error) {
        throwRpcError(
          "failed to create transaction",
          transactionErrorCodes.createFailed,
          error,
          { ledgerId: input.ledgerId },
        );
      }
      if (typeof data === "string") return data;
    },

    async createBalanceAdjustment(input) {
      const { data, error } = await supabase.rpc(
        "create_balance_adjustment_transaction",
        {
          p_ledger_id: input.ledgerId,
          p_account_id: input.accountId,
          p_signed_delta: input.signedDelta,
          p_transaction_at: input.transactionAt,
          p_note: input.note,
        },
      );
      if (error) {
        const code = findRpcErrorCode(error.details, transactionRpcErrorCodes);
        if (
          code === transactionErrorCodes.balanceAdjustmentAccountArchived ||
          code === transactionErrorCodes.amountInvalid
        ) {
          logger.error("[transaction] 余额变更写入校验失败", {
            databaseCode: error.code,
            databaseDetails: error.details,
          });
          throw new ValidationError(
            code,
            code === transactionErrorCodes.amountInvalid
              ? balanceAdjustmentErrorMessages.amountInvalid
              : balanceAdjustmentErrorMessages.archivedCreate,
          );
        }
        throwRpcError(
          "余额变更写入失败",
          transactionErrorCodes.createFailed,
          error,
          { ledgerId: input.ledgerId },
        );
      }
      if (typeof data === "string") return data;
    },

    async createTransfer(input) {
      const { data, error } = await supabase.rpc(
        "create_transfer_transaction",
        {
          p_amount: input.transferAmount,
          p_to_amount: input.transferTargetAmount ?? null,
          p_fee_amount: input.transferFeeAmount ?? null,
          p_from_account_id: input.accountId,
          p_ledger_id: input.ledgerId,
          p_note: input.note,
          p_to_account_id: input.transferTargetAccountId,
          p_transaction_at: input.transactionAt,
        },
      );
      if (error) {
        throwRpcError(
          "failed to create transfer transaction",
          transactionErrorCodes.createFailed,
          error,
          { ledgerId: input.ledgerId },
        );
      }
      if (typeof data === "string") return data;
    },

    isMultiAccountPaymentEnabled(ledgerId) {
      return loadLedgerFeatureEnabled({
        column: "multi_account_payment_enabled",
        errorCode: "transaction_multi_account_payment_setting_load_failed",
        errorMessage:
          transactionLoadErrorMessages.multiAccountPaymentSettingLoadFailed,
        ledgerId,
        logMessage:
          "[transaction] failed to load multi account payment setting",
      });
    },

    isSpecialStatusEnabled(ledgerId) {
      return loadLedgerFeatureEnabled({
        column: "transaction_item_special_status_enabled",
        errorCode: "transaction_special_status_setting_load_failed",
        errorMessage:
          transactionLoadErrorMessages.specialStatusSettingLoadFailed,
        ledgerId,
        logMessage: "[transaction] failed to load special status setting",
      });
    },

    async countAttachments(ledgerId, transactionRecordId) {
      // 与读取照片接口条件一致（只算已上传、已关联到该记录的照片）。
      const { count, error } = await supabase
        .from("transaction_attachment")
        .select("id", { count: "exact", head: true })
        .eq("ledger_id", ledgerId)
        .eq("transaction_record_id", transactionRecordId)
        .eq("status", "uploaded");
      if (error) {
        logger.error("[transaction] failed to count transaction attachments", {
          databaseCode: error.code,
          ledgerId,
          transactionRecordId,
        });
        throw toRepositoryError(
          "transaction_attachments_load_failed",
          transactionLoadErrorMessages.recordLoadFailed,
        );
      }
      return count ?? 0;
    },

    async findActiveRecord(ledgerId, transactionRecordId) {
      const { data, error } = await supabase
        .from("transaction_record")
        .select(
          "id, type, transaction_at, merchant_id, note, created_by, created_at, created_via_api_token, updated_by, updated_at, updated_via_api_token",
        )
        .eq("id", transactionRecordId)
        .eq("ledger_id", ledgerId)
        .eq("status", "active")
        .in("type", ["normal", "transfer", "balance_adjustment"])
        .maybeSingle();
      if (error) {
        logger.error(
          "[transaction] failed to load transaction permission record",
          {
            databaseCode: error.code,
            ledgerId,
            transactionRecordId,
          },
        );
        throw toRepositoryError(
          transactionErrorCodes.updateFailed,
          transactionLoadErrorMessages.recordLoadFailed,
        );
      }
      return data as TransactionRecordDbRow | null;
    },

    async findImportSource(ledgerId, transactionRecordId) {
      const { data, error } = await supabase
        .from("transaction_record_import_source")
        .select("source")
        .eq("transaction_record_id", transactionRecordId)
        .eq("ledger_id", ledgerId)
        .maybeSingle();
      if (error) {
        logger.error("[transaction] failed to load record import source", {
          databaseCode: error.code,
          ledgerId,
          transactionRecordId,
        });
        throw toRepositoryError(
          transactionErrorCodes.updateFailed,
          transactionLoadErrorMessages.recordLoadFailed,
        );
      }
      return (data?.source as TransactionImportSource | undefined) ?? null;
    },

    async findUserSummaries(ledgerId, userIds) {
      const uniqueUserIds = [...new Set(userIds)];
      if (uniqueUserIds.length === 0) return [];
      const [userResult, settingResult] = await Promise.all([
        supabase
          .from("app_user")
          .select("id, display_name")
          .in("id", uniqueUserIds),
        supabase
          .from("ledger_member_display_setting")
          .select("user_id, display_name, display_color")
          .eq("ledger_id", ledgerId)
          .in("user_id", uniqueUserIds),
      ]);
      if (userResult.error || settingResult.error) {
        logger.error("[transaction] failed to load transaction recorders", {
          ledgerId,
          userDatabaseCode: userResult.error?.code,
          settingDatabaseCode: settingResult.error?.code,
        });
        throw toRepositoryError(
          "transaction_recorders_load_failed",
          transactionLoadErrorMessages.recordersLoadFailed,
        );
      }
      const settingByUserId = new Map(
        (settingResult.data ?? []).map((setting) => [
          setting.user_id,
          setting as LedgerMemberDisplaySettingDbRow,
        ]),
      );
      return (userResult.data ?? []).map((user) => {
        const setting = settingByUserId.get(user.id);
        const displayName = setting?.display_name?.trim();
        return {
          display_color:
            setting?.display_color && isThemeColorKey(setting.display_color)
              ? setting.display_color
              : null,
          display_name: displayName || user.display_name,
          id: user.id,
        };
      });
    },

    async listActiveMemberIds(ledgerId) {
      const { data, error } = await supabase
        .from("ledger_member")
        .select("user_id")
        .eq("ledger_id", ledgerId)
        .eq("status", "active");
      if (error) {
        logger.error("[transaction] failed to load active members", {
          databaseCode: error.code,
          ledgerId,
        });
        throw toRepositoryError(
          "transaction_members_load_failed",
          transactionLoadErrorMessages.membersLoadFailed,
        );
      }
      return (data ?? []).map((row) => row.user_id);
    },

    async listItems(ledgerId, transactionRecordIds, page) {
      const uniqueIds = [...new Set(transactionRecordIds)];
      if (uniqueIds.length === 0) return [];

      // `in.(...)` 的 id 列表会写进请求 URL，过长会被网关以 414 拒绝（导入大量
      // 数据后一次扫描上千条记录时会触发），因此按块分别查询。同一条记录的明细
      // 始终落在同一块内，块内保持原有排序；分页读取时不切块以保证 range 语义。
      const idChunks = page
        ? [uniqueIds]
        : chunkArray(uniqueIds, itemQueryRecordIdChunkSize);
      const chunkRows = await Promise.all(
        idChunks.map(async (ids) => {
          let query = supabase
            .from("transaction_item_with_refund_and_manual_settlement")
            .select(
              "id, transaction_record_id, account_id, category_id, amount, business_net_amount, balance_delta, note, special_status, manually_settled, refunded_amount, reimbursement_amount, remaining_offset_amount, is_settled, is_refund_income, is_reimbursement_income, has_refund_link, has_reimbursement_link, updated_at",
            )
            .eq("ledger_id", ledgerId)
            .in("transaction_record_id", ids)
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true });
          if (page) {
            query = query.range(page.offset, page.offset + page.limit - 1);
          }
          const { data, error } = await query;
          if (error) {
            logger.error("[transaction] failed to load transaction items", {
              databaseCode: error.code,
              ledgerId,
            });
            throw toRepositoryError(
              "transaction_items_load_failed",
              transactionLoadErrorMessages.itemsLoadFailed,
            );
          }
          return data ?? [];
        }),
      );

      return chunkRows
        .flat()
        .map((row) =>
          toTransactionItemDbRow(row as TransactionItemRepositoryRow),
        );
    },

    async listPayments(ledgerId, transactionRecordIds, page) {
      const uniqueIds = [...new Set(transactionRecordIds)];
      if (uniqueIds.length === 0) return [];

      // 分块方式与 listItems 相同，避免 `in.(...)` 的 id 列表过长被网关拒绝。
      const idChunks = page
        ? [uniqueIds]
        : chunkArray(uniqueIds, itemQueryRecordIdChunkSize);
      const chunkRows = await Promise.all(
        idChunks.map(async (ids) => {
          let query = supabase
            .from("transaction_payment")
            .select(
              "transaction_record_id, account_id, amount, balance_delta, sort_order",
            )
            .eq("ledger_id", ledgerId)
            .in("transaction_record_id", ids)
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true });
          if (page) {
            query = query.range(page.offset, page.offset + page.limit - 1);
          }
          const { data, error } = await query;
          if (error) {
            logger.error("[transaction] failed to load transaction payments", {
              databaseCode: error.code,
              ledgerId,
            });
            throw toRepositoryError(
              "transaction_payments_load_failed",
              transactionLoadErrorMessages.paymentsLoadFailed,
            );
          }
          return data ?? [];
        }),
      );

      return chunkRows
        .flat()
        .map((row) =>
          toTransactionPaymentDbRow(row as TransactionPaymentRepositoryRow),
        );
    },

    async loadDashboardMonthSource({ dateEnd, dateStart, ledgerId }) {
      const { data: recordData, error: recordError } = await supabase
        .from("transaction_record")
        .select("id")
        .eq("ledger_id", ledgerId)
        .eq("status", "active")
        .in("type", ["normal", "transfer"])
        .gte("transaction_at", dateStart)
        .lt("transaction_at", dateEnd);

      if (recordError) {
        logger.error("[transaction] failed to load dashboard month records", {
          databaseCode: recordError.code,
          ledgerId,
        });
        throw toRepositoryError(
          "transaction_dashboard_summary_load_failed",
          transactionLoadErrorMessages.dashboardSummaryLoadFailed,
        );
      }

      const recordIds = (recordData ?? []).map((record) => record.id);
      if (recordIds.length === 0)
        return { categories: [], items: [], records: [] };
      const rateRows = await this.loadRecordRates(ledgerId, recordIds);
      const rateById = new Map(rateRows.map((rate) => [rate.record_id, rate]));
      const records = recordIds.map((id) => ({
        id,
        ledger_rate: rateById.get(id)?.ledger_rate ?? null,
      }));

      const { data: itemData, error: itemError } = await supabase
        .from("transaction_item_with_refund")
        .select(
          "transaction_record_id, category_id, amount, business_net_amount",
        )
        .eq("ledger_id", ledgerId)
        .in("transaction_record_id", recordIds);

      if (itemError) {
        logger.error("[transaction] failed to load dashboard month items", {
          databaseCode: itemError.code,
          ledgerId,
        });
        throw toRepositoryError(
          "transaction_dashboard_summary_load_failed",
          transactionLoadErrorMessages.dashboardSummaryLoadFailed,
        );
      }

      const items = (itemData ?? []).map((row) =>
        toTransactionDashboardSummaryItem(
          row as TransactionDashboardSummaryRepositoryRow,
        ),
      );
      const categoryIds = [
        ...new Set(
          items
            .map((item) => item.category_id)
            .filter((categoryId): categoryId is string => categoryId !== null),
        ),
      ];
      if (categoryIds.length === 0) return { categories: [], items, records };

      const { data: categoryData, error: categoryError } = await supabase
        .from("category")
        .select("id, type")
        .eq("ledger_id", ledgerId)
        .in("id", categoryIds);

      if (categoryError) {
        logger.error(
          "[transaction] failed to load dashboard month category types",
          {
            databaseCode: categoryError.code,
            ledgerId,
          },
        );
        throw toRepositoryError(
          "transaction_dashboard_summary_load_failed",
          transactionLoadErrorMessages.dashboardSummaryLoadFailed,
        );
      }

      return {
        categories: (categoryData ?? []) as TransactionDashboardCategory[],
        items,
        records,
      };
    },

    async loadFilteredPage(input) {
      const { data, error } = await supabase.rpc(
        "load_filtered_transaction_page",
        {
          p_ledger_id: input.ledgerId,
          p_scope: input.scope,
          p_month: input.month ? `${input.month}-01` : null,
          p_link_kind: input.linkKind ?? null,
          p_query: input.query,
          p_merchant_priority_id: input.merchantPriorityId ?? null,
          ...(input.historyMerchantId
            ? { p_history_merchant_id: input.historyMerchantId }
            : {}),
          p_special_statuses:
            input.specialStatuses?.map((status) =>
              toTransactionSpecialStatusStorageValue(status),
            ) ?? null,
          p_settled: input.settled ?? false,
          p_offset: input.offset,
          p_limit: 20,
        },
      );
      const parsed = filteredPageResultSchema.safeParse(data);
      if (error || !parsed.success) {
        logger.error("[transaction] failed to load filtered transaction page", {
          databaseCode: error?.code,
          ledgerId: input.ledgerId,
        });
        throw toRepositoryError(
          "transaction_filtered_page_load_failed",
          transactionLoadErrorMessages.itemsLoadFailed,
        );
      }
      return parsed.data;
    },

    async loadRecordRates(ledgerId, recordIds) {
      return loadTransactionRecordLedgerRates(
        supabase,
        logger,
        ledgerId,
        recordIds,
      );
    },

    async listRecords(input) {
      let query = supabase
        .from("transaction_record")
        .select(
          "id, type, transaction_at, merchant_id, note, created_by, created_at",
        )
        .eq("ledger_id", input.ledgerId)
        .eq("status", "active")
        .in(
          "type",
          input.recordTypes ?? ["normal", "transfer", "balance_adjustment"],
        );
      if (input.recordIds) query = query.in("id", input.recordIds);
      if (input.dateStart) query = query.gte("transaction_at", input.dateStart);
      if (input.dateEnd) query = query.lt("transaction_at", input.dateEnd);
      if (input.recordType === "transfer") query = query.eq("type", "transfer");
      if (input.recordType === "expense") {
        query = query.in("type", ["normal", "transfer"]);
      } else if (
        input.recordType === "normal" ||
        input.recordType === "income" ||
        input.recordType === "refundableExpense"
      ) {
        query = query.eq("type", "normal");
      }
      if (input.merchantId) {
        query = query.eq("merchant_id", input.merchantId);
      } else if (input.groupKeyPushDown?.groupBy === "merchant") {
        query =
          input.groupKeyPushDown.groupKey === "unknown"
            ? query.is("merchant_id", null)
            : query.eq("merchant_id", input.groupKeyPushDown.groupKey);
      }
      if (input.memberId) {
        query = query.eq("created_by", input.memberId);
      } else if (input.groupKeyPushDown?.groupBy === "member") {
        query =
          input.groupKeyPushDown.groupKey === "unknown"
            ? query.is("created_by", null)
            : query.eq("created_by", input.groupKeyPushDown.groupKey);
      }
      query = query
        .order("transaction_at", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });
      if (input.limit !== undefined) {
        const offset = Math.max(0, input.offset ?? 0);
        query = query.range(offset, offset + input.limit - 1);
      }
      const { data, error } = await query;
      if (error) {
        logger.error("[transaction] failed to load transaction records", {
          databaseCode: error.code,
          ledgerId: input.ledgerId,
        });
        throw toRepositoryError(
          "transaction_records_load_failed",
          transactionLoadErrorMessages.recordsLoadFailed,
        );
      }
      const records = (data ?? []) as TransactionRecordDbRow[];
      if (!input.includeAttachmentCount) return records;
      const counts = await this.loadAttachmentCounts(
        input.ledgerId,
        records
          .filter((record) => record.type === "normal")
          .map((record) => record.id),
      );
      return records.map((record) =>
        record.type === "normal"
          ? { ...record, attachment_count: counts.get(record.id) ?? 0 }
          : record,
      );
    },

    async loadAttachmentCounts(ledgerId, recordIds) {
      const counts = new Map<string, number>();
      // 查询每页一次，按 100 个 ID 分块；不在列表里对每条记录请求照片。
      for (const ids of chunkArray(recordIds, itemQueryRecordIdChunkSize)) {
        const { data: attachmentRows, error: attachmentError } = await supabase
          .from("transaction_attachment")
          .select("transaction_record_id")
          .eq("ledger_id", ledgerId)
          .in("transaction_record_id", ids);
        if (attachmentError) {
          logger.error("[transaction] failed to load attachment indicators", {
            databaseCode: attachmentError.code,
            ledgerId,
          });
          throw toRepositoryError(
            "transaction_attachments_load_failed",
            transactionLoadErrorMessages.recordsLoadFailed,
          );
        }
        for (const row of attachmentRows ?? []) {
          if (row.transaction_record_id) {
            counts.set(
              row.transaction_record_id,
              (counts.get(row.transaction_record_id) ?? 0) + 1,
            );
          }
        }
      }
      return counts;
    },

    async loadGroupSummaries(input) {
      const { data, error } = await supabase.rpc(
        "load_transaction_group_summaries_with_special_status",
        {
          p_account_id: input.accountId ?? null,
          p_category_id: input.categoryId ?? null,
          p_date_end: input.dateEnd ?? null,
          p_date_start: input.dateStart ?? null,
          p_group_by: input.groupBy,
          p_holder_id: input.holderId ?? null,
          p_ledger_id: input.ledgerId,
          p_limit: input.limit,
          p_member_id: input.memberId ?? null,
          p_merchant_id: input.merchantId ?? null,
          p_offset: input.offset,
          p_parent_category_id: input.parentCategoryId ?? null,
          p_query: input.query ?? null,
          p_record_type: input.recordType,
          p_special_statuses: input.specialStatuses?.map((status) =>
            toTransactionSpecialStatusStorageValue(status),
          ),
        },
      );
      if (error) {
        logger.error("[transaction] failed to load group summaries", {
          databaseCode: error.code,
          groupBy: input.groupBy,
          ledgerId: input.ledgerId,
        });
        throw toRepositoryError(
          "transaction_group_summaries_load_failed",
          transactionLoadErrorMessages.groupSummariesLoadFailed,
        );
      }
      const rows = (data ?? []) as RawTransactionGroupSummaryRow[];
      return fillGroupSummaryLabels(
        input.groupBy,
        rows,
        isCategoryGroupBy(input.groupBy)
          ? await loadSystemCategoryKeys(
              input.ledgerId,
              rows.map((row) => row.group_key),
            )
          : undefined,
      );
    },

    async updateNormal(input) {
      const { error } = await supabase.rpc("update_transaction", {
        p_attachment_ids: input.attachmentIds ?? null,
        p_items: input.items.map(toTransactionItemRpcPayload),
        p_ledger_id: input.ledgerId,
        p_merchant_id: input.merchantId,
        p_note: input.note,
        p_payments: toTransactionPaymentRpcPayload(input.payments),
        p_transaction_at: input.transactionAt,
        p_transaction_record_id: input.transactionRecordId,
        p_type: input.type,
      });
      if (error) {
        throwRpcError(
          "failed to update transaction",
          transactionErrorCodes.updateFailed,
          error,
          {
            ledgerId: input.ledgerId,
            transactionRecordId: input.transactionRecordId,
          },
        );
      }
    },

    async updateBalanceAdjustment(input) {
      const { error } = await supabase.rpc(
        "update_balance_adjustment_transaction",
        {
          p_ledger_id: input.ledgerId,
          p_transaction_record_id: input.transactionRecordId,
          p_transaction_at: input.transactionAt,
          p_note: input.note,
        },
      );
      if (error)
        throwRpcError(
          "failed to update balance adjustment",
          transactionErrorCodes.updateFailed,
          error,
          { ledgerId: input.ledgerId },
        );
    },
    async updateTransfer(input) {
      const { error } = await supabase.rpc("update_transfer_transaction", {
        p_amount: input.transferAmount,
        p_to_amount: input.transferTargetAmount ?? null,
        p_fee_amount: input.transferFeeAmount ?? null,
        p_from_account_id: input.accountId,
        p_ledger_id: input.ledgerId,
        p_note: input.note,
        p_to_account_id: input.transferTargetAccountId,
        p_transaction_at: input.transactionAt,
        p_transaction_record_id: input.transactionRecordId,
      });
      if (error) {
        throwRpcError(
          "failed to update transfer transaction",
          transactionErrorCodes.updateFailed,
          error,
          {
            ledgerId: input.ledgerId,
            transactionRecordId: input.transactionRecordId,
          },
        );
      }
    },

    async listActiveRecordCreators(ledgerId, transactionRecordIds) {
      const { data, error } = await supabase
        .from("transaction_record")
        .select("id, created_by")
        .eq("ledger_id", ledgerId)
        .eq("status", "active")
        .in("id", transactionRecordIds);
      if (error) {
        logger.error(
          "[transaction] failed to load batch void permission records",
          { databaseCode: error.code, ledgerId },
        );
        throw toRepositoryError(
          transactionErrorCodes.voidFailed,
          transactionLoadErrorMessages.recordLoadFailed,
        );
      }
      return (data ?? []) as { created_by: string | null; id: string }[];
    },

    async voidMany(ledgerId, transactionRecordIds) {
      const { data, error } = await supabase.rpc("void_transactions", {
        p_ledger_id: ledgerId,
        p_transaction_record_ids: transactionRecordIds,
      });
      if (error) {
        throwRpcError(
          "failed to void transactions",
          transactionErrorCodes.voidFailed,
          error,
          { ledgerId },
        );
      }
      return (data ?? []) as {
        outcome: TransactionBatchVoidOutcome;
        record_id: string;
      }[];
    },

    async void(ledgerId, transactionRecordId) {
      const { error } = await supabase.rpc("void_transaction", {
        p_ledger_id: ledgerId,
        p_transaction_record_id: transactionRecordId,
      });
      if (error) {
        throwRpcError(
          "failed to void transaction",
          transactionErrorCodes.voidFailed,
          error,
          { ledgerId, transactionRecordId },
        );
      }
    },
  };
}

function toTransactionItemDbRow({
  amount,
  balance_delta: balanceDelta,
  business_net_amount: businessNetAmount,
  refunded_amount: refundedAmount,
  reimbursement_amount: reimbursementAmount,
  remaining_offset_amount: remainingOffsetAmount,
  ...row
}: TransactionItemRepositoryRow): TransactionItemDbRow {
  return {
    ...row,
    amount: toTransactionAmountText(amount),
    ...(businessNetAmount == null
      ? {}
      : { business_net_amount: toTransactionAmountText(businessNetAmount) }),
    ...(balanceDelta == null
      ? {}
      : { balance_delta: toTransactionAmountText(balanceDelta) }),
    ...(refundedAmount == null
      ? {}
      : { refunded_amount: toTransactionAmountText(refundedAmount) }),
    ...(reimbursementAmount == null
      ? {}
      : {
          reimbursement_amount: toTransactionAmountText(reimbursementAmount),
        }),
    ...(remainingOffsetAmount == null
      ? {}
      : {
          remaining_offset_amount: toTransactionAmountText(
            remainingOffsetAmount,
          ),
        }),
  };
}

function toTransactionPaymentDbRow({
  amount,
  balance_delta: balanceDelta,
  ...row
}: TransactionPaymentRepositoryRow): TransactionPaymentDbRow {
  return {
    ...row,
    amount: toTransactionAmountText(amount),
    balance_delta: toTransactionAmountText(balanceDelta),
  };
}

function toTransactionDashboardSummaryItem({
  amount,
  business_net_amount: businessNetAmount,
  ...row
}: TransactionDashboardSummaryRepositoryRow): TransactionDashboardSummaryItem {
  return {
    ...row,
    amount: toTransactionAmountText(amount),
    ...(businessNetAmount == null
      ? {}
      : { business_net_amount: toTransactionAmountText(businessNetAmount) }),
  };
}

function toTransactionAmountText(value: number | string) {
  return String(value);
}
