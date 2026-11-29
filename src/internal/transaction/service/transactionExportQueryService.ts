import type { TransactionRecordDbRow } from "internal/db-types";
import type {
  TransactionExportPayment,
  TransactionExportRecord,
} from "internal/transaction/entity/transactionExportRecord";
import type { TransactionIncomeLinkRepository } from "internal/transaction/repository/transactionIncomeLinkRepository";
import { chunkArray } from "utils/collections";
import type { AttachmentStorageRepository } from "internal/transaction/repository/attachmentStorageRepository";
import { transactionAttachmentMessages } from "config/transactionAttachmentMessages";
import { transactionLoadErrorMessages } from "internal/transaction/errors";
import { ValidationError } from "internal/shared/errors/appError";
import type { TransactionContextRepository } from "internal/transaction/repository/transactionRepository";
import {
  requireActiveLedgerMemberRole,
  type LedgerAccessService,
} from "internal/ledger";
import { readAllPages } from "internal/shared/supabase/readAllPages";
import { requireItemAccountId } from "internal/transaction/util/grouping/recordAccounts";

export type TransactionExportPhoto = {
  recordId: string;
  sortOrder: number;
  fullUrl: string;
};

export interface TransactionExportQueryService {
  listPhotosForExport(input: {
    ledgerId: string;
    userId: string;
    recordIds: string[];
  }): Promise<TransactionExportPhoto[]>;
  listAllForExport(input: {
    ledgerId: string;
    userId: string;
    dateStart?: string;
    dateEnd?: string;
    recordTypes?: TransactionExportRecord["type"][];
  }): Promise<TransactionExportRecord[]>;
}

export function createTransactionExportQueryService({
  attachmentStorageRepository,
  transactionIncomeLinkRepository,
  transactionRepository,
  ledgerAccessService,
}: {
  attachmentStorageRepository: Pick<
    AttachmentStorageRepository,
    "listByRecords" | "getSignedReadUrls"
  >;
  transactionIncomeLinkRepository?: Pick<
    TransactionIncomeLinkRepository,
    "listByIncomeItemIds"
  >;
  transactionRepository: TransactionContextRepository;
  ledgerAccessService: LedgerAccessService;
}): TransactionExportQueryService {
  return {
    async listPhotosForExport({ ledgerId, userId, recordIds }) {
      await requireActiveLedgerMemberRole(ledgerAccessService, {
        ledgerId,
        userId,
      });
      const attachments = await attachmentStorageRepository.listByRecords(
        ledgerId,
        recordIds,
      );
      const photos: TransactionExportPhoto[] = [];
      // Storage 批量签发有数量上限；分批处理可避免单次请求过大。
      for (let offset = 0; offset < attachments.length; offset += 100) {
        const group = attachments.slice(offset, offset + 100);
        const signed = await attachmentStorageRepository.getSignedReadUrls(
          group,
          6 * 60 * 60,
        );
        const urls = new Map(signed.map((photo) => [photo.id, photo.fullUrl]));
        for (const attachment of group) {
          const fullUrl = urls.get(attachment.id);
          if (!fullUrl || !attachment.transaction_record_id) {
            throw new ValidationError(
              "transaction_export_photo_invalid",
              transactionAttachmentMessages.loadFailed,
            );
          }
          photos.push({
            fullUrl,
            recordId: attachment.transaction_record_id,
            sortOrder: attachment.sort_order,
          });
        }
      }
      return photos.sort(
        (a, b) =>
          a.recordId.localeCompare(b.recordId) || a.sortOrder - b.sortOrder,
      );
    },

    async listAllForExport({
      ledgerId,
      userId,
      dateStart,
      dateEnd,
      recordTypes,
    }) {
      await requireActiveLedgerMemberRole(ledgerAccessService, {
        ledgerId,
        userId,
      });
      const result: TransactionExportRecord[] = [];
      const seen = new Set<string>();
      const createdAtByRecord = new Map<string, string>();
      let hasIncomeLinks = false;
      const requiredRecordIds = new Set<string>();
      async function appendRecords(records: TransactionRecordDbRow[]) {
        records = records.filter((record) => !seen.has(record.id));
        if (records.length === 0) return;
        for (const record of records) {
          seen.add(record.id);
          createdAtByRecord.set(record.id, record.created_at);
        }
        const normalRecordIds = records
          .filter((record) => record.type === "normal")
          .map((record) => record.id);
        const [items, payments, users] = await Promise.all([
          readAllPages((offset, limit) =>
            transactionRepository.listItems(
              ledgerId,
              records.map((record) => record.id),
              { offset, limit },
            ),
          ),
          normalRecordIds.length > 0
            ? readAllPages((offset, limit) =>
                transactionRepository.listPayments(ledgerId, normalRecordIds, {
                  offset,
                  limit,
                }),
              )
            : Promise.resolve([]),
          transactionRepository.findUserSummaries(
            ledgerId,
            records.flatMap((record) =>
              record.created_by ? [record.created_by] : [],
            ),
          ),
        ]);
        const originalByIncomeId = new Map<string, string>();
        const incomeIds = items.flatMap((item) =>
          item.id && (item.is_refund_income || item.is_reimbursement_income)
            ? [item.id]
            : [],
        );
        const linkRepository = transactionIncomeLinkRepository;
        if (linkRepository) {
          for (const ids of chunkArray(incomeIds, 100)) {
            const links = await linkRepository.listByIncomeItemIds(
              ledgerId,
              ids,
            );
            for (const link of links) {
              const targets = [
                ...(link.refundItem ? [link.refundItem] : []),
                ...link.reimbursementItems,
              ];
              if (targets.length !== 1) {
                throw new ValidationError(
                  "transaction_income_links_load_failed",
                  transactionLoadErrorMessages.incomeLinksLoadFailed,
                );
              }
              const target = targets[0];
              if (target) {
                hasIncomeLinks = true;
                originalByIncomeId.set(link.incomeItemId, target.id);
                requiredRecordIds.add(target.transactionRecordId);
              }
            }
          }
        }
        if (incomeIds.some((id) => !originalByIncomeId.has(id))) {
          throw new ValidationError(
            "transaction_income_links_load_failed",
            transactionLoadErrorMessages.incomeLinksLoadFailed,
          );
        }
        const recorderById = new Map(
          users.map((user) => [user.id, user.display_name]),
        );
        const itemsByRecord = new Map<string, typeof items>();
        for (const item of items) {
          const recordItems =
            itemsByRecord.get(item.transaction_record_id) ?? [];
          recordItems.push(item);
          itemsByRecord.set(item.transaction_record_id, recordItems);
        }
        const paymentsByRecord = new Map<string, TransactionExportPayment[]>();
        for (const payment of payments) {
          const recordPayments =
            paymentsByRecord.get(payment.transaction_record_id) ?? [];
          recordPayments.push({
            accountId: payment.account_id,
            amount: payment.amount,
          });
          paymentsByRecord.set(payment.transaction_record_id, recordPayments);
        }
        result.push(
          ...records.map((record): TransactionExportRecord => {
            const common = {
              id: record.id,
              transactionAt: record.transaction_at,
              merchantId: record.merchant_id,
              recorderName: record.created_by
                ? (recorderById.get(record.created_by) ?? "")
                : "",
              note: record.note ?? "",
            };
            const recordItems = itemsByRecord.get(record.id) ?? [];
            if (record.type === "normal") {
              return {
                ...common,
                type: "normal",
                items: recordItems.map((item) => ({
                  categoryId: item.category_id,
                  amount: item.amount,
                  ...(item.id ? { id: item.id } : {}),
                  ...(item.special_status ? { pendingReimbursement: true } : {}),
                  ...(item.id && originalByIncomeId.has(item.id)
                    ? { originalExpenseItemId: originalByIncomeId.get(item.id) }
                    : {}),
                })),
                payments: paymentsByRecord.get(record.id) ?? [],
              };
            }
            // 转账 / 余额调整的账户仍在明细上；普通记录的账户只来自付款明细。
            return {
              ...common,
              type: record.type,
              items: recordItems.map((item) => ({
                accountId: requireItemAccountId(item),
                categoryId: item.category_id,
                amount: item.amount,
                balanceDelta: item.balance_delta ?? item.amount,
              })),
            };
          }),
        );
      }
      // 先读取日期区间，再按关联补齐完整原支出记录；新补入的混合账单
      // 也可能包含其他关联，直至闭包完整，不重复读取已经导出的记录。
      for (let offset = 0; ; ) {
        const records = await transactionRepository.listRecords({
          ledgerId,
          recordType: "all",
          ...(dateStart ? { dateStart } : {}),
          ...(dateEnd ? { dateEnd } : {}),
          ...(recordTypes ? { recordTypes } : {}),
          offset,
          limit: 100,
        });
        if (records.length === 0) break;
        await appendRecords(records);
        offset += records.length;
      }
      for (;;) {
        const missing = [...requiredRecordIds].filter((id) => !seen.has(id));
        if (missing.length === 0) break;
        for (const ids of chunkArray(missing, 100)) {
          const records = await transactionRepository.listRecords({
            ledgerId,
            recordType: "normal",
            recordTypes: ["normal"],
            recordIds: ids,
            offset: 0,
            limit: 100,
          });
          await appendRecords(records);
          if (ids.some((id) => !seen.has(id))) {
            throw new ValidationError(
              "transaction_income_links_load_failed",
              transactionLoadErrorMessages.incomeLinksLoadFailed,
            );
          }
        }
      }
      // 同一交易时间的核销按创建时间分配。导出的关联文件按原始时间正序，
      // 保证同时间多笔退款/报销重新写入时仍按原顺序分配倒赚。
      if (hasIncomeLinks) {
        result.sort((a, b) => {
          const byDate = a.transactionAt.localeCompare(b.transactionAt);
          if (byDate !== 0) return byDate;
          const aCreated = createdAtByRecord.get(a.id) ?? "";
          const bCreated = createdAtByRecord.get(b.id) ?? "";
          return aCreated.localeCompare(bCreated);
        });
      }
      return result;
    },
  };
}
