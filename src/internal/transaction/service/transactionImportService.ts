import type { TransactionPayment } from "internal/transaction/entity/transactionPayment";
import { ValidationError } from "internal/shared/errors/appError";
import { readAllPages } from "internal/shared/supabase/readAllPages";
import type {
  TransactionFormRepository,
  TransactionItemInput,
} from "internal/transaction/repository/transactionRepository";
import {
  transactionErrorCodes,
  transactionValidationErrorMessages,
} from "internal/transaction/errors";
import type { TransactionService } from "internal/transaction/service/transactionService";
import { toTransactionTimestamp } from "internal/transaction/util/transactionTimestamp";

export type ImportTransactionItemInput = Omit<TransactionItemInput, "id">;

export type ImportNormalTransactionInput = {
  attachmentIds?: string[];
  payments: TransactionPayment[];
  items: ImportTransactionItemInput[];
  ledgerId: string;
  merchantId: string | null;
  note: string | null;
  timeZoneOffsetMinutes: number;
  transactionAt: string;
  type: "expense" | "income";
};

export type ImportTransferTransactionInput = {
  accountId: string;
  ledgerId: string;
  note: string | null;
  timeZoneOffsetMinutes: number;
  transactionAt: string;
  transferAmount: number;
  transferFeeAmount?: number | null;
  transferTargetAmount?: number;
  transferTargetAccountId: string;
};

export type ImportBalanceAdjustmentInput = Omit<
  ImportTransferTransactionInput,
  "transferAmount" | "transferTargetAmount" | "transferTargetAccountId"
> & { signedDelta: number };

/** 写入后的记录 ID（后台导入撤回用，#1242）；RPC 未返回时为 null。 */
export type ImportedTransaction = { recordId: string | null };

export interface TransactionImportService {
  createBalanceAdjustment(
    input: ImportBalanceAdjustmentInput,
  ): Promise<ImportedTransaction>;
  createNormal(
    input: ImportNormalTransactionInput,
    collectItemIds?: boolean,
  ): Promise<ImportedTransaction & { itemIds?: string[] }>;
  createTransfer(
    input: ImportTransferTransactionInput,
  ): Promise<ImportedTransaction>;
}

function dateInvalid(): ValidationError {
  return new ValidationError(
    transactionErrorCodes.dateInvalid,
    transactionValidationErrorMessages[transactionErrorCodes.dateInvalid],
  );
}

function toImportTransactionTimestamp(value: string, offsetMinutes: number) {
  const timestamp = toTransactionTimestamp(value, offsetMinutes, "import");
  if (!timestamp) throw dateInvalid();
  return timestamp;
}

/**
 * 导入专用交易窄接口。写入仍委托正式 TransactionService，因此权限、RLS 与
 * 交易 RPC 的领域校验保持原样。
 */
export function createTransactionImportService({
  service,
  transactionRepository,
}: {
  service: TransactionService;
  transactionRepository: Pick<TransactionFormRepository, "listItems">;
}): TransactionImportService {
  return {
    async createNormal(input, collectItemIds) {
      const { timeZoneOffsetMinutes, ...transaction } = input;
      const recordId = await service.createNormal({
        ...transaction,
        transactionAt: toImportTransactionTimestamp(
          input.transactionAt,
          timeZoneOffsetMinutes,
        ),
      });
      if (!recordId) return { recordId: null };
      if (!collectItemIds) return { recordId };
      // 正式 RPC 按传入明细顺序写 sort_order；读取使用相同顺序。
      // 写入已提交，读取失败时不抛出写入错误，避免把成功记录误报为失败。
      try {
        const items = await readAllPages((offset, limit) =>
          transactionRepository.listItems(input.ledgerId, [recordId], {
            offset,
            limit,
          }),
        );
        const ids = items.flatMap((item) => (item.id ? [item.id] : []));
        return ids.length === input.items.length
          ? { itemIds: ids, recordId }
          : { recordId };
      } catch {
        return { recordId };
      }
    },

    async createBalanceAdjustment(input) {
      const { timeZoneOffsetMinutes, ...transaction } = input;
      const recordId = await service.createBalanceAdjustment({
        ...transaction,
        transactionAt: toImportTransactionTimestamp(
          input.transactionAt,
          timeZoneOffsetMinutes,
        ),
      });
      return { recordId: recordId ?? null };
    },

    async createTransfer(input) {
      const { timeZoneOffsetMinutes, ...transaction } = input;
      const recordId = await service.createTransfer({
        ...transaction,
        transactionAt: toImportTransactionTimestamp(
          input.transactionAt,
          timeZoneOffsetMinutes,
        ),
      });
      return { recordId: recordId ?? null };
    },
  };
}
