import { merchantRecentTransactionLimit } from "@/constants/recentUsage";
import {
  canWriteTransaction,
  requireActiveLedgerMemberRole,
  type LedgerAccessService,
} from "internal/ledger";
import type { MerchantQueryService } from "internal/merchant";
import {
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";
import {
  merchantEntryErrorMessages,
  transactionErrorCodes,
  transactionValidationErrorMessages,
} from "internal/transaction/errors";
import type { MerchantEntryRepository } from "internal/transaction/repository/merchantEntryRepository";
import {
  transactionLedgerQuerySchema,
  transactionOffsetEntryQuerySchema,
  merchantEntrySuggestionsQuerySchema,
  merchantRepeatPatternsQuerySchema,
  itemNoteCategoriesInputSchema,
  type FrequentMerchant,
  type ItemNoteCategories,
  type MerchantEntrySuggestions,
  type MerchantRepeatPatterns,
  type MerchantRepeatPeriod,
} from "internal/transaction/schema";
import { requireTransactionUserId } from "internal/transaction/service/read/transactionReadAccess";
import {
  frequentMerchantLimit,
  recommendedAccountPrefillLimit,
} from "internal/transaction/service/read/recentUsage";
import { buildMerchantEntrySuggestions } from "internal/transaction/util/merchantEntrySuggestions";
import {
  buildMerchantRepeatPatterns,
  merchantRepeatPeriodMonths,
} from "internal/transaction/util/merchantRepeatPatterns";
import { resolveReceiptItemCategories } from "internal/transaction/util/receiptItemCategories";

// 相近商品名与商家常用分类看这个商家最近的多少条明细。
const merchantItemHistoryLimit = 300;
// 再记一笔最多看这个商家最近的多少笔（近 1 年也够用）。
const merchantRepeatRecordLimit = 1000;

import type { TransactionOffsetEntry } from "internal/transaction/entity/offsetEntry";

export interface MerchantEntryQueryService {
  getOffsetEntry(input: {
    ledgerId: string;
    recordId: string;
    kind: "refund" | "reimbursement";
  }): Promise<TransactionOffsetEntry | null>;
  getFrequentMerchants(input: {
    ledgerId: string;
  }): Promise<FrequentMerchant[]>;
  getMerchantSuggestions(input: {
    ledgerId: string;
    merchantId: string;
  }): Promise<MerchantEntrySuggestions>;
  getItemNoteCategories(input: {
    ledgerId: string;
    notes: string[];
    merchantId?: string;
  }): Promise<ItemNoteCategories>;
  /** #1542 再记一笔：自己在这个商家亲手记过的各种订单与次数。 */
  getMerchantRepeatPatterns(input: {
    ledgerId: string;
    merchantId: string;
    period?: MerchantRepeatPeriod;
  }): Promise<MerchantRepeatPatterns>;
}

type MerchantEntryQueryServiceDependencies = {
  currentUserId: string | null;
  ledgerAccessService: LedgerAccessService;
  merchantQueryService: Pick<MerchantQueryService, "findSummariesByIds">;
  repository: MerchantEntryRepository;
};

export function createMerchantEntryQueryService({
  currentUserId,
  ledgerAccessService,
  merchantQueryService,
  repository,
}: MerchantEntryQueryServiceDependencies): MerchantEntryQueryService {
  async function authorize(ledgerId: string) {
    return requireActiveLedgerMemberRole(ledgerAccessService, {
      ledgerId,
      userId: requireTransactionUserId(currentUserId),
    });
  }
  async function requireMerchant(ledgerId: string, merchantId: string) {
    const merchants = await merchantQueryService.findSummariesByIds({
      ledgerId,
      merchantIds: [merchantId],
    });
    if (!merchants.some((merchant) => merchant.id === merchantId)) {
      throw new NotFoundError(
        transactionErrorCodes.merchantInvalid,
        transactionValidationErrorMessages[
          transactionErrorCodes.merchantInvalid
        ],
      );
    }
  }
  function invalid(): never {
    throw new ValidationError(
      "validation_failed",
      merchantEntryErrorMessages.invalid,
    );
  }
  return {
    async getOffsetEntry({ ledgerId, recordId, kind }) {
      if (
        !transactionOffsetEntryQuerySchema.safeParse({
          ledgerId,
          recordId,
          kind,
        }).success
      )
        return null;
      requireTransactionUserId(currentUserId);
      // RPC 自身再次校验记账权限，读取与 Service 的权限防线可以并行。
      const [role, data] = await Promise.all([
        authorize(ledgerId),
        repository.loadOffsetEntry(ledgerId, recordId, kind),
      ]);
      if (!canWriteTransaction(role) || !data) return null;
      const currency = data.entry.candidates[0]?.accountCurrency;
      const accounts = buildMerchantEntrySuggestions(
        data.merchantHistory,
      ).recommendedAccountIds;
      const recommendedAccountId = accounts
        .slice(0, recommendedAccountPrefillLimit)
        .find((id) =>
          data.merchantHistory.some((record) =>
            record.payments.some(
              (payment) =>
                payment.accountId === id &&
                payment.currency === currency &&
                !payment.isArchived,
            ),
          ),
        );
      return {
        ...data.entry,
        accountId: recommendedAccountId ?? data.entry.accountId,
      };
    },
    async getFrequentMerchants(input) {
      requireTransactionUserId(currentUserId);
      const parsed = transactionLedgerQuerySchema.safeParse(input);
      if (!parsed.success) invalid();
      await authorize(parsed.data.ledgerId);
      return repository.loadFrequentMerchantCounts(
        parsed.data.ledgerId,
        frequentMerchantLimit,
      );
    },
    async getMerchantSuggestions(input) {
      requireTransactionUserId(currentUserId);
      const parsed = merchantEntrySuggestionsQuerySchema.safeParse(input);
      if (!parsed.success) invalid();
      const { ledgerId, merchantId } = parsed.data;
      await authorize(ledgerId);
      await requireMerchant(ledgerId, merchantId);
      return buildMerchantEntrySuggestions(
        await repository.loadMerchantHistory(
          ledgerId,
          merchantId,
          merchantRecentTransactionLimit,
        ),
      );
    },
    async getMerchantRepeatPatterns(input) {
      requireTransactionUserId(currentUserId);
      const parsed = merchantRepeatPatternsQuerySchema.safeParse(input);
      if (!parsed.success) invalid();
      const { ledgerId, merchantId, period } = parsed.data;
      await authorize(ledgerId);
      await requireMerchant(ledgerId, merchantId);
      const records = await repository.loadMerchantRepeatRecords(
        ledgerId,
        merchantId,
        merchantRepeatPeriodMonths[period],
        merchantRepeatRecordLimit,
      );
      return { patterns: buildMerchantRepeatPatterns(records), period };
    },
    async getItemNoteCategories(input) {
      requireTransactionUserId(currentUserId);
      const parsed = itemNoteCategoriesInputSchema.safeParse(input);
      if (!parsed.success) invalid();
      const { ledgerId, merchantId } = parsed.data;
      await authorize(ledgerId);
      const notes = [...new Set(parsed.data.notes)];
      const [exact, merchantHistory] = await Promise.all([
        notes.length > 0
          ? repository.loadItemNoteCategories(ledgerId, notes)
          : [],
        merchantId
          ? repository.loadMerchantItemHistory(
              ledgerId,
              merchantId,
              merchantItemHistoryLimit,
            )
          : [],
      ]);
      return resolveReceiptItemCategories(notes, exact, merchantHistory);
    },
  };
}
