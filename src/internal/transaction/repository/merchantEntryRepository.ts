import type { Logger } from "internal/shared/logging/logger";
import type { AuthenticatedSupabaseClient } from "internal/shared/supabase/authenticatedClient";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";
import type { MerchantEntryHistoryRecord } from "internal/transaction/entity/merchantEntryHistory";
import type { MerchantRepeatRecord } from "internal/transaction/entity/merchantRepeatRecord";
import { merchantEntryErrorMessages } from "internal/transaction/errors";
import type {
  FrequentMerchant,
  ItemNoteCategory,
} from "internal/transaction/schema";

import type { TransactionOffsetEntry } from "internal/transaction/entity/offsetEntry";

type TransactionOffsetEntryData = {
  entry: TransactionOffsetEntry;
  merchantHistory: MerchantEntryHistoryRecord[];
};

export interface MerchantEntryRepository {
  loadOffsetEntry(
    ledgerId: string,
    recordId: string,
    kind: "refund" | "reimbursement",
  ): Promise<TransactionOffsetEntryData | null>;
  loadFrequentMerchantCounts(
    ledgerId: string,
    limit: number,
  ): Promise<FrequentMerchant[]>;
  loadMerchantHistory(
    ledgerId: string,
    merchantId: string,
    limit: number,
  ): Promise<MerchantEntryHistoryRecord[]>;
  loadMerchantRepeatRecords(
    ledgerId: string,
    merchantId: string,
    months: number,
    limit: number,
  ): Promise<MerchantRepeatRecord[]>;
  loadItemNoteCategories(
    ledgerId: string,
    notes: string[],
  ): Promise<ItemNoteCategory[]>;
  loadMerchantItemHistory(
    ledgerId: string,
    merchantId: string,
    limit: number,
  ): Promise<{ note: string | null; categoryId: string }[]>;
}

export function createMerchantEntryRepository(
  supabase: AuthenticatedSupabaseClient,
  logger: Logger,
): MerchantEntryRepository {
  function fail(code: string | undefined): never {
    logger.error("[transaction] failed to load merchant entry suggestions", {
      databaseCode: code,
    });
    throw toRepositoryError(
      "transaction_merchant_suggestions_load_failed",
      merchantEntryErrorMessages.loadFailed,
    );
  }
  return {
    async loadOffsetEntry(ledgerId, recordId, kind) {
      const { data, error } = await supabase.rpc(
        "load_transaction_offset_entry",
        {
          p_ledger_id: ledgerId,
          p_record_id: recordId,
          p_kind: kind,
        },
      );
      if (error) fail(error.code);
      return data as TransactionOffsetEntryData | null;
    },
    async loadFrequentMerchantCounts(ledgerId, limit) {
      const { data, error } = await supabase.rpc(
        "load_frequent_transaction_merchants",
        { p_ledger_id: ledgerId, p_limit: limit },
      );
      if (error) fail(error.code);
      return (
        (data ?? []) as { merchant_id: string; record_count: number | string }[]
      ).map((row) => ({
        merchantId: row.merchant_id,
        recordCount: Number(row.record_count),
      }));
    },
    async loadMerchantHistory(ledgerId, merchantId, limit) {
      const { data, error } = await supabase.rpc(
        "load_merchant_entry_history",
        { p_ledger_id: ledgerId, p_merchant_id: merchantId, p_limit: limit },
      );
      if (error) fail(error.code);
      return (data ?? []) as MerchantEntryHistoryRecord[];
    },
    async loadMerchantRepeatRecords(ledgerId, merchantId, months, limit) {
      const { data, error } = await supabase.rpc(
        "load_merchant_repeat_records",
        {
          p_ledger_id: ledgerId,
          p_merchant_id: merchantId,
          p_months: months,
          p_limit: limit,
        },
      );
      if (error) fail(error.code);
      return (data ?? []) as MerchantRepeatRecord[];
    },
    async loadItemNoteCategories(ledgerId, notes) {
      const { data, error } = await supabase.rpc("load_item_note_categories", {
        p_ledger_id: ledgerId,
        p_notes: notes,
      });
      if (error) fail(error.code);
      return (data ?? []) as ItemNoteCategory[];
    },
    async loadMerchantItemHistory(ledgerId, merchantId, limit) {
      const { data, error } = await supabase.rpc("load_merchant_item_history", {
        p_ledger_id: ledgerId,
        p_merchant_id: merchantId,
        p_limit: limit,
      });
      if (error) fail(error.code);
      return (
        (data ?? []) as { note: string | null; category_id: string }[]
      ).map((row) => ({ note: row.note, categoryId: row.category_id }));
    },
  };
}
