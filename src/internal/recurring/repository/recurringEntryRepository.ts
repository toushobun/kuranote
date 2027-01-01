import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  RecurringEntry,
  RecurringEntryInput,
} from "internal/recurring/entity/recurringEntry";
import {
  recurringErrorCodes,
  recurringErrorMessages,
} from "internal/recurring/errors";
import { recurringTemplateSchema } from "internal/recurring/schema";
import type { Logger } from "internal/shared/logging/logger";
import { toRepositoryError } from "internal/shared/supabase/repositoryError";

type RecurringEntryRow = {
  id: string;
  created_by: string;
  name: string | null;
  enabled: boolean;
  auto_time: string;
  frequency: RecurringEntry["schedule"]["frequency"];
  day_rule: RecurringEntry["schedule"]["dayRule"];
  day_of_month: number | null;
  month: number | null;
  weekday: number | null;
  holiday_shift: RecurringEntry["schedule"]["holidayShift"];
  holiday_country: RecurringEntry["schedule"]["holidayCountry"];
  due_action: RecurringEntry["dueAction"];
  start_date: string;
  end_date: string | null;
  generate_from: string;
  template: unknown;
};

export type RecurringOccurrence = {
  dueDate: string;
  recurringEntryId: string;
};

export type RecurringOccurrenceStatus = "recorded" | "skipped";

const entryColumns =
  "id, created_by, name, enabled, auto_time, frequency, day_rule, day_of_month, month, weekday, holiday_shift, holiday_country, due_action, start_date, end_date, generate_from, template";

/** 数据库行转为规则；内容格式不对（被手动改坏等）的规则不返回，避免整页读取失败。 */
function toEntry(row: RecurringEntryRow): RecurringEntry | null {
  const template = recurringTemplateSchema.safeParse(row.template);
  if (!template.success) return null;
  return {
    autoTime: row.auto_time.slice(0, 5),
    createdBy: row.created_by,
    dueAction: row.due_action,
    enabled: row.enabled,
    generateFrom: row.generate_from,
    id: row.id,
    name: row.name,
    schedule: {
      dayOfMonth: row.day_of_month,
      dayRule: row.day_rule,
      endDate: row.end_date,
      frequency: row.frequency,
      holidayCountry: row.holiday_country,
      holidayShift: row.holiday_shift,
      month: row.month,
      startDate: row.start_date,
      weekday: row.weekday,
    },
    template: template.data,
  };
}

function toRow(input: RecurringEntryInput) {
  const { schedule } = input;
  return {
    auto_time: input.autoTime,
    day_of_month: schedule.dayOfMonth,
    day_rule: schedule.dayRule,
    due_action: input.dueAction,
    enabled: input.enabled,
    end_date: schedule.endDate,
    frequency: schedule.frequency,
    holiday_country: schedule.holidayCountry,
    holiday_shift: schedule.holidayShift,
    month: schedule.month,
    name: input.name,
    start_date: schedule.startDate,
    template: input.template,
    weekday: schedule.weekday,
  };
}

function toEntries(rows: RecurringEntryRow[] | null) {
  return (rows ?? []).flatMap((row) => toEntry(row) ?? []);
}

function toOccurrences(
  rows: { recurring_entry_id: string; due_date: string }[] | null,
): RecurringOccurrence[] {
  return (rows ?? []).map((row) => ({
    dueDate: row.due_date,
    recurringEntryId: row.recurring_entry_id,
  }));
}

export type RecurringTemplateReferences = {
  accountIds: readonly string[];
  categoryIds: readonly string[];
  merchantIds: readonly string[];
};

export interface RecurringEntryRepository {
  list(ledgerId: string): Promise<RecurringEntry[]>;
  /** 分类、账户、商家都在这个账本里且没删除（归档）。 */
  referencesAvailable(
    ledgerId: string,
    references: RecurringTemplateReferences,
  ): Promise<boolean>;
  find(ledgerId: string, id: string): Promise<RecurringEntry | null>;
  listOccurrences(
    entryIds: readonly string[],
    fromDate: string,
  ): Promise<RecurringOccurrence[]>;
  create(
    ledgerId: string,
    userId: string,
    input: RecurringEntryInput,
    generateFrom: string,
  ): Promise<string>;
  /** 返回是否改到了（没有权限时 RLS 不更新任何行）。 */
  update(
    ledgerId: string,
    id: string,
    input: RecurringEntryInput,
    generateFrom: string,
  ): Promise<boolean>;
  delete(ledgerId: string, id: string): Promise<boolean>;
  /** 同一到期日已处理过时什么都不做。 */
  insertOccurrence(input: {
    recurringEntryId: string;
    dueDate: string;
    status: RecurringOccurrenceStatus;
    transactionRecordId: string | null;
  }): Promise<void>;
}

/** 当前用户身份的读写（RLS 保护）。 */
export function createSupabaseRecurringEntryRepository(
  supabase: SupabaseClient,
  logger: Logger,
): RecurringEntryRepository {
  function fail(
    operation: string,
    error: { code?: string | null },
    code: string = recurringErrorCodes.loadFailed,
    message: string = recurringErrorMessages.loadFailed,
  ): never {
    logger.error(`[recurring] ${operation} failed`, {
      databaseCode: error.code,
    });
    throw toRepositoryError(code, message);
  }

  async function countActive(
    table: "account" | "category" | "merchant",
    ledgerId: string,
    ids: readonly string[],
  ) {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return true;
    const { count, error } = await supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("ledger_id", ledgerId)
      .eq("is_archived", false)
      .in("id", unique);
    if (error) fail("referencesAvailable", error);
    return count === unique.length;
  }

  return {
    async referencesAvailable(ledgerId, references) {
      const results = await Promise.all([
        countActive("account", ledgerId, references.accountIds),
        countActive("category", ledgerId, references.categoryIds),
        countActive("merchant", ledgerId, references.merchantIds),
      ]);
      return results.every(Boolean);
    },

    async list(ledgerId) {
      const { data, error } = await supabase
        .from("recurring_entry")
        .select(entryColumns)
        .eq("ledger_id", ledgerId)
        .order("created_at", { ascending: true });
      if (error) fail("list", error);
      return toEntries(data as RecurringEntryRow[] | null);
    },

    async find(ledgerId, id) {
      const { data, error } = await supabase
        .from("recurring_entry")
        .select(entryColumns)
        .eq("ledger_id", ledgerId)
        .eq("id", id)
        .maybeSingle();
      if (error) fail("find", error);
      return data ? toEntry(data as RecurringEntryRow) : null;
    },

    async listOccurrences(entryIds, fromDate) {
      if (entryIds.length === 0) return [];
      const { data, error } = await supabase
        .from("recurring_entry_occurrence")
        .select("recurring_entry_id, due_date")
        .in("recurring_entry_id", [...entryIds])
        .gte("due_date", fromDate);
      if (error) fail("listOccurrences", error);
      return toOccurrences(data);
    },

    async create(ledgerId, userId, input, generateFrom) {
      const { data, error } = await supabase
        .from("recurring_entry")
        .insert({
          ...toRow(input),
          created_by: userId,
          generate_from: generateFrom,
          ledger_id: ledgerId,
        })
        .select("id")
        .single();
      if (error || !data) {
        fail(
          "create",
          error ?? {},
          recurringErrorCodes.saveFailed,
          recurringErrorMessages.saveFailed,
        );
      }
      return (data as { id: string }).id;
    },

    async update(ledgerId, id, input, generateFrom) {
      const { data, error } = await supabase
        .from("recurring_entry")
        .update({ ...toRow(input), generate_from: generateFrom })
        .eq("ledger_id", ledgerId)
        .eq("id", id)
        .select("id");
      if (error) {
        fail(
          "update",
          error,
          recurringErrorCodes.saveFailed,
          recurringErrorMessages.saveFailed,
        );
      }
      return (data ?? []).length > 0;
    },

    async delete(ledgerId, id) {
      const { data, error } = await supabase
        .from("recurring_entry")
        .delete()
        .eq("ledger_id", ledgerId)
        .eq("id", id)
        .select("id");
      if (error) {
        fail(
          "delete",
          error,
          recurringErrorCodes.deleteFailed,
          recurringErrorMessages.deleteFailed,
        );
      }
      return (data ?? []).length > 0;
    },

    async insertOccurrence(input) {
      const { error } = await supabase
        .from("recurring_entry_occurrence")
        .upsert(
          {
            due_date: input.dueDate,
            recurring_entry_id: input.recurringEntryId,
            status: input.status,
            transaction_record_id: input.transactionRecordId,
          },
          {
            ignoreDuplicates: true,
            onConflict: "recurring_entry_id,due_date",
          },
        );
      if (error) {
        fail(
          "insertOccurrence",
          error,
          recurringErrorCodes.occurrenceFailed,
          recurringErrorMessages.occurrenceFailed,
        );
      }
    },
  };
}

export interface RecurringAutoRepository {
  /** 启用中的「自动记下」规则；给了账本时只读这个账本的。 */
  listAutoEntries(
    ledgerId?: string,
  ): Promise<(RecurringEntry & { ledgerId: string })[]>;
  listOccurrences(
    entryIds: readonly string[],
    fromDate: string,
  ): Promise<RecurringOccurrence[]>;
  createTransaction(input: {
    recurringEntryId: string;
    dueDate: string;
    transactionAt: string;
    payload: unknown;
  }): Promise<string | null>;
}

/** 自动记下用（service_role）：读取「自动记下」规则，以创建人身份写入记录。 */
export function createRecurringAutoRepository(
  supabase: SupabaseClient,
): RecurringAutoRepository {
  return {
    async listAutoEntries(ledgerId) {
      let query = supabase
        .from("recurring_entry")
        .select(`${entryColumns}, ledger_id`)
        .eq("due_action", "auto")
        .eq("enabled", true);
      if (ledgerId) query = query.eq("ledger_id", ledgerId);
      const { data, error } = await query;
      if (error) throw new Error("recurring_auto_list_failed");
      return ((data ?? []) as (RecurringEntryRow & { ledger_id: string })[])
        .map((row) => {
          const entry = toEntry(row);
          return entry ? { ...entry, ledgerId: row.ledger_id } : null;
        })
        .filter((entry) => entry !== null);
    },

    async listOccurrences(entryIds, fromDate) {
      if (entryIds.length === 0) return [];
      const { data, error } = await supabase
        .from("recurring_entry_occurrence")
        .select("recurring_entry_id, due_date")
        .in("recurring_entry_id", [...entryIds])
        .gte("due_date", fromDate);
      if (error) throw new Error("recurring_auto_occurrences_failed");
      return toOccurrences(data);
    },

    async createTransaction(input) {
      const { data, error } = await supabase.rpc(
        "create_recurring_entry_transaction",
        {
          p_due_date: input.dueDate,
          p_payload: input.payload,
          p_recurring_entry_id: input.recurringEntryId,
          p_transaction_at: input.transactionAt,
        },
      );
      if (error) throw new Error("recurring_auto_create_failed");
      return typeof data === "string" ? data : null;
    },
  };
}
