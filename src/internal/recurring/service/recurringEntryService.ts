import type { CurrentLedger } from "internal/ledger";
import { canModifyTransaction, canWriteTransaction } from "internal/ledger";
import type {
  RecurringEntry,
  RecurringEntryInput,
  RecurringEntryView,
  RecurringTemplate,
} from "internal/recurring/entity/recurringEntry";
import type {
  RecurringHolidayCountry,
  RecurringSchedule,
} from "internal/recurring/entity/recurringSchedule";
import {
  recurringErrorCodes,
  recurringErrorMessages,
} from "internal/recurring/errors";
import type {
  RecurringEntryRepository,
  RecurringOccurrence,
} from "internal/recurring/repository/recurringEntryRepository";
import { todayIn } from "internal/recurring/util/recurringClock";
import {
  addDays,
  listDueDates,
  nextDueDates,
} from "internal/recurring/util/recurringSchedule";
import {
  AuthorizationError,
  NotFoundError,
  ValidationError,
} from "internal/shared/errors/appError";

/** 某国家某天是否休息日（节假日数据只在服务端，由组合根注入）。 */
export type RecurringRestDayCheck = (
  country: RecurringHolidayCountry,
  isoDate: string,
) => boolean;

/** 新增页「接下来」显示的到期日个数。 */
const recurringPreviewCount = 3;

export type RecurringEntryService = {
  listViews(): Promise<RecurringEntryView[]>;
  getView(id: string): Promise<RecurringEntryView | null>;
  create(input: RecurringEntryInput): Promise<string>;
  update(id: string, input: RecurringEntryInput): Promise<void>;
  remove(id: string): Promise<void>;
  skip(id: string, dueDate: string): Promise<void>;
  /** 待记账在记一笔保存后，记下对应的记录。 */
  markRecorded(
    id: string,
    dueDate: string,
    transactionRecordId: string | null,
  ): Promise<void>;
  previewDates(schedule: RecurringSchedule): string[];
};

type RecurringEntryServiceDependencies = {
  currentLedger: CurrentLedger;
  isRestDay: RecurringRestDayCheck;
  now?: () => Date;
  repository: RecurringEntryRepository;
  userId: string;
};

function handledKey(entryId: string, dueDate: string) {
  return `${entryId}:${dueDate}`;
}

/** 到期的日期里还没处理的（待记账），以及之后的下一个到期日。 */
export function buildRecurringEntryView(
  entry: RecurringEntry,
  handled: ReadonlySet<string>,
  isRestDay: (isoDate: string) => boolean,
  today: string,
  canEdit: boolean,
): RecurringEntryView {
  if (!entry.enabled) {
    return { ...entry, canEdit, nextDueDate: null, pendingDates: [] };
  }
  // 自动记下今天的还没轮到；过了今天仍未记下的（失败等）才算待记账。
  const lastDue = entry.dueAction === "auto" ? addDays(today, -1) : today;
  const pendingDates =
    lastDue < entry.generateFrom
      ? []
      : listDueDates(
          entry.schedule,
          isRestDay,
          entry.generateFrom,
          lastDue,
        ).filter((date) => !handled.has(handledKey(entry.id, date)));
  const from = today > entry.generateFrom ? today : entry.generateFrom;
  const nextDueDate =
    nextDueDates(entry.schedule, isRestDay, from, 3).find(
      (date) =>
        !handled.has(handledKey(entry.id, date)) &&
        !pendingDates.includes(date),
    ) ?? null;
  return { ...entry, canEdit, nextDueDate, pendingDates };
}

/** 内容用到的分类、账户、商家。 */
export function recurringTemplateReferences(template: RecurringTemplate) {
  if (template.type === "transfer") {
    return {
      accountIds: [template.accountId, template.transferTargetAccountId],
      categoryIds: [],
      merchantIds: [],
    };
  }
  return {
    accountIds: template.payments.map((payment) => payment.accountId),
    categoryIds: template.items.flatMap((item) => item.categoryId ?? []),
    merchantIds: template.merchantId ? [template.merchantId] : [],
  };
}

function scheduleKey(
  entry: Pick<RecurringEntry, "dueAction" | "enabled" | "schedule">,
) {
  return JSON.stringify([entry.dueAction, entry.enabled, entry.schedule]);
}

export function createRecurringEntryService({
  currentLedger,
  isRestDay,
  now = () => new Date(),
  repository,
  userId,
}: RecurringEntryServiceDependencies): RecurringEntryService {
  const ledgerId = currentLedger.id;
  const role = currentLedger.currentUserRole;
  const restDayFor = (country: RecurringHolidayCountry) => (date: string) =>
    isRestDay(country, date);
  const today = (country: RecurringHolidayCountry) => todayIn(country, now());
  const canEdit = (entry: RecurringEntry) =>
    canModifyTransaction({ createdBy: entry.createdBy, role, userId });

  function requireWrite() {
    if (!canWriteTransaction(role)) {
      throw new AuthorizationError(
        recurringErrorCodes.forbidden,
        recurringErrorMessages.forbidden,
      );
    }
  }

  /** 自动记下到期时没人确认，保存时就要确认分类、账户、商家都还能用。 */
  async function requireAvailableReferences(input: RecurringEntryInput) {
    if (input.dueAction !== "auto" || !input.enabled) return;
    const available = await repository.referencesAvailable(
      ledgerId,
      recurringTemplateReferences(input.template),
    );
    if (!available) {
      throw new ValidationError(
        recurringErrorCodes.autoUnavailable,
        recurringErrorMessages.autoUnavailable,
      );
    }
  }

  async function requireEntry(id: string) {
    const entry = await repository.find(ledgerId, id);
    if (!entry) {
      throw new NotFoundError(
        recurringErrorCodes.notFound,
        recurringErrorMessages.notFound,
      );
    }
    return entry;
  }

  async function toViews(entries: RecurringEntry[]) {
    const from = entries.reduce<string | null>(
      (min, entry) =>
        min === null || entry.generateFrom < min ? entry.generateFrom : min,
      null,
    );
    const occurrences: RecurringOccurrence[] = from
      ? await repository.listOccurrences(
          entries.map((entry) => entry.id),
          from,
        )
      : [];
    const handled = new Set(
      occurrences.map((item) =>
        handledKey(item.recurringEntryId, item.dueDate),
      ),
    );
    return entries.map((entry) =>
      buildRecurringEntryView(
        entry,
        handled,
        restDayFor(entry.schedule.holidayCountry),
        today(entry.schedule.holidayCountry),
        canEdit(entry),
      ),
    );
  }

  return {
    async listViews() {
      return toViews(await repository.list(ledgerId));
    },

    async getView(id) {
      const entry = await repository.find(ledgerId, id);
      if (!entry) return null;
      return (await toViews([entry]))[0];
    },

    async create(input) {
      requireWrite();
      await requireAvailableReferences(input);
      return repository.create(
        ledgerId,
        userId,
        input,
        today(input.schedule.holidayCountry),
      );
    },

    async update(id, input) {
      requireWrite();
      const entry = await requireEntry(id);
      if (!canEdit(entry)) {
        throw new AuthorizationError(
          recurringErrorCodes.forbidden,
          recurringErrorMessages.forbidden,
        );
      }
      await requireAvailableReferences(input);
      // 改了日期规则、到期时的处理或开关：之前的日期不再补记、也不再算待记账。
      const generateFrom =
        scheduleKey(entry) === scheduleKey(input)
          ? entry.generateFrom
          : today(input.schedule.holidayCountry);
      const updated = await repository.update(
        ledgerId,
        id,
        input,
        generateFrom,
      );
      if (!updated) {
        throw new AuthorizationError(
          recurringErrorCodes.forbidden,
          recurringErrorMessages.forbidden,
        );
      }
    },

    async remove(id) {
      requireWrite();
      const entry = await requireEntry(id);
      if (!canEdit(entry) || !(await repository.delete(ledgerId, id))) {
        throw new AuthorizationError(
          recurringErrorCodes.forbidden,
          recurringErrorMessages.forbidden,
        );
      }
    },

    async skip(id, dueDate) {
      requireWrite();
      await requireEntry(id);
      await repository.insertOccurrence({
        dueDate,
        recurringEntryId: id,
        status: "skipped",
        transactionRecordId: null,
      });
    },

    async markRecorded(id, dueDate, transactionRecordId) {
      requireWrite();
      await requireEntry(id);
      await repository.insertOccurrence({
        dueDate,
        recurringEntryId: id,
        status: "recorded",
        transactionRecordId,
      });
    },

    previewDates(schedule) {
      const from = today(schedule.holidayCountry);
      return nextDueDates(
        schedule,
        restDayFor(schedule.holidayCountry),
        from,
        recurringPreviewCount,
      );
    },
  };
}
