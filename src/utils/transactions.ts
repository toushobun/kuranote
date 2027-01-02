import { serverFallbackTimeZone, transactionTimeLocale } from "config/dateTime";
import type {
  CategorySummaryItem,
  TransactionAmountSummary,
  TransactionDateGroup,
  TransactionListItem,
  TransactionRecordType,
} from "types/transactions";
import { getCurrencySymbol } from "utils/currency";
import { getAmountDecimalPlaces } from "utils/transactionAmountInput";
import { weekdayLabel } from "utils/weekday";
import { getIntlLocale, translate } from "i18n/translate";

const minimumDateLabelRefreshDelayMs = 1;

export function formatNumber(amount: string, currency?: string) {
  const value = Number(amount);

  if (!Number.isFinite(value)) return amount;

  return new Intl.NumberFormat(getIntlLocale(), {
    maximumFractionDigits: currency ? getAmountDecimalPlaces(currency) : 2,
    minimumFractionDigits: 0,
  }).format(value);
}

/** 不带正负号的「符号 + 金额」，如 ¥120,000；组头合计与「共同支付」提示共用。 */
export function formatUnsignedCurrencyAmount(amount: string, currency: string) {
  const currencySymbol = getCurrencySymbol(currency);
  const value = Number(amount);

  if (!Number.isFinite(value))
    return `${currencySymbol}${formatNumber(amount, currency)}`;

  return `${currencySymbol}${formatNumber(String(Math.abs(value)), currency)}`;
}

export function formatPlainAmount(amount: string, currency = "") {
  const formattedAmount = formatNumber(amount, currency);

  return currency ? `${formattedAmount} ${currency}` : formattedAmount;
}

export function formatSignedNumber(amount: string) {
  const value = Number(amount);

  if (!Number.isFinite(value)) return amount;

  const abs = new Intl.NumberFormat(getIntlLocale(), {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Math.abs(value));

  return value >= 0 ? `+${abs}` : `-${abs}`;
}

/**
 * 库里的明细金额转成表单、导出与接口用的金额：「优惠抵扣」（#835）在库里是负数，对外一律用正数。
 */
export function toEntryItemAmount(amount: string) {
  return amount.trim().replace(/^-/, "");
}

export function hasBusinessNetAmountOffset(
  amount: string,
  businessNetAmount?: string | null,
): businessNetAmount is string {
  return (
    businessNetAmount !== undefined &&
    businessNetAmount !== null &&
    Number(businessNetAmount) !== Number(amount)
  );
}

// 退款 / 报销关联的候选必须与收款账户币种一致；账户未选择时视为不一致。

export function formatTransactionRowAmount(
  type: TransactionRecordType | "balance_adjustment",
  amount: string,
  currency = "",
) {
  if (type === "balance_adjustment") {
    return formatTransactionRowAmount(
      Number(amount) < 0 ? "expense" : "income",
      String(Math.abs(Number(amount))),
      currency,
    );
  }
  const formattedAmount = formatNumber(amount, currency);
  const displayAmount = currency
    ? `${getCurrencySymbol(currency)} ${formattedAmount}`
    : formattedAmount;
  const amountValue = Number(amount);

  if (
    type === "transfer" ||
    (Number.isFinite(amountValue) && amountValue === 0)
  ) {
    return displayAmount;
  }

  return `${type === "expense" ? "-" : "+"} ${displayAmount}`;
}

/** 转账在列表行显示的账户：「转出 → 转入」（服务器读出与待上传预览共用）。 */
export function formatTransferAccountName(fromName: string, toName: string) {
  return `${fromName} → ${toName}`;
}

export function getCategoryLabel(items: CategorySummaryItem[]): string | null {
  if (items.length === 0) return null;
  const top = items.reduce((a, b) =>
    Number(a.amount) >= Number(b.amount) ? a : b,
  );
  const label = top.parentCategoryName
    ? `${top.parentCategoryName}·${top.categoryName}`
    : top.categoryName;
  return items.length >= 2
    ? translate("format.transactions.categoryAndMore", { label })
    : label;
}

export function createTransactionAmountSummary(
  currency: string,
): TransactionAmountSummary {
  return {
    balance: "0",
    currency,
    expense: "0",
    income: "0",
  };
}

export function addTransactionAmount(
  summary: TransactionAmountSummary,
  type: TransactionRecordType | "balance_adjustment",
  amount: string,
) {
  if (type === "transfer" || type === "balance_adjustment") return;

  const value = Number(amount);

  if (!Number.isFinite(value)) return;

  if (type === "income") {
    summary.income = String(Number(summary.income) + value);
    summary.balance = String(Number(summary.balance) + value);
    return;
  }

  summary.expense = String(Number(summary.expense) + value);
  summary.balance = String(Number(summary.balance) - value);
}

export function normalizeMonth(month?: string | null) {
  if (month && isMonthText(month)) {
    return month;
  }

  return getDateKeyInTimeZone(
    new Date().toISOString(),
    serverFallbackTimeZone,
  ).slice(0, 7);
}

export function getMonthBounds(month: string) {
  const [yearText, monthText] = month.split("-");
  const year = Number(yearText);
  const monthIndex = Number(monthText) - 1;

  return {
    endIso: getMonthStartUtcIso(year, monthIndex + 1, serverFallbackTimeZone),
    startIso: getMonthStartUtcIso(year, monthIndex, serverFallbackTimeZone),
  };
}

export function shiftMonth(month: string, delta: number) {
  const [yearText, monthText] = month.split("-");
  const date = new Date(
    Date.UTC(Number(yearText), Number(monthText) - 1 + delta, 1),
  );
  const year = date.getUTCFullYear();
  const monthValue = String(date.getUTCMonth() + 1).padStart(2, "0");

  return `${year}-${monthValue}`;
}

export function formatMonthLabel(month: string) {
  const [yearText, monthText] = month.split("-");

  return translate("dateTime.yearMonth", {
    month: String(Number(monthText)),
    year: yearText,
  });
}

export function formatDateKey(value: string) {
  return getDateKeyInTimeZone(value, serverFallbackTimeZone);
}

/** 小票来源和关联候选共用的月/日显示，始终保留两位数字。 */
export function formatTransactionMonthDay(value: string) {
  return formatDateKey(value).slice(5).replace("-", "/");
}

export function formatDateLabel(dateKey: string) {
  const date = new Date(`${dateKey}T00:00:00Z`);
  const day = date.getUTCDate();
  const relativeLabel = getRelativeDateLabel(dateKey);

  return translate("dateTime.dayWithWeekday", {
    day: String(day),
    weekday: relativeLabel ?? weekdayLabel(date.getUTCDay()),
  });
}

export function getDateLabelRefreshDelayMs(current = new Date()) {
  const todayKey = getDateKeyInTimeZone(
    current.toISOString(),
    serverFallbackTimeZone,
  );
  const nextDateKey = shiftDateKey(todayKey, 1);
  const nextDateStartMs = getDateStartUtcMs(
    nextDateKey,
    serverFallbackTimeZone,
  );

  return Math.max(
    nextDateStartMs - current.getTime(),
    minimumDateLabelRefreshDelayMs,
  );
}

export function getCurrentMonthRange() {
  const month = normalizeMonth();

  return {
    ...getMonthBounds(month),
    month,
    monthLabel: formatMonthLabel(month),
  };
}

/** 同一记录只用换算后的金额参加小计，转账和余额调整不计入收支。 */
export function addConvertedItemToSummary(
  summary: TransactionAmountSummary,
  item: TransactionListItem,
): void {
  if (item.type === "balance_adjustment") return;
  if (item.type === "transfer") {
    if (!item.transferFeeAmount) return;
    if (item.converted_amount === null) {
      summary.missingRateCount = (summary.missingRateCount ?? 0) + 1;
    } else {
      addTransactionAmount(
        summary,
        "expense",
        String(Math.abs(Number(item.converted_amount))),
      );
    }
    return;
  }
  if (item.converted_amount === null) {
    summary.missingRateCount = (summary.missingRateCount ?? 0) + 1;
  } else {
    addTransactionAmount(summary, item.type, item.converted_amount);
  }
}

export function groupTransactionItemsByDate(
  items: TransactionListItem[],
  currency: string,
): TransactionDateGroup[] {
  const groupByDate = new Map<string, TransactionDateGroup>();

  for (const item of items) {
    const dateKey = formatDateKey(item.transaction_at);
    const group = groupByDate.get(dateKey) ?? {
      date: dateKey,
      items: [],
      label: formatDateLabel(dateKey),
      summary: createTransactionAmountSummary(currency),
    };

    group.items.push(item);
    addConvertedItemToSummary(group.summary, item);
    groupByDate.set(dateKey, group);
  }

  return [...groupByDate.values()];
}

export function formatTransactionAt(value: string) {
  return new Intl.DateTimeFormat(getIntlLocale(), {
    day: "2-digit",
    hour: "2-digit",
    // en-US 用 hour12: false 时零点会显示成 24。
    hourCycle: "h23",
    minute: "2-digit",
    month: "2-digit",
    second: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

const recordMetaTimeFormat = new Intl.DateTimeFormat("zh-CN", {
  day: "2-digit",
  hour: "2-digit",
  hour12: false,
  minute: "2-digit",
  month: "2-digit",
  timeZone: serverFallbackTimeZone,
  year: "numeric",
});

/** 编辑页「记录 / 修改」的时间（#712），例：2026/10/29 12:20（英语 10/29/2026 12:20）。 */
export function formatRecordMetaTime(value: string) {
  const parts = Object.fromEntries(
    recordMetaTimeFormat
      .formatToParts(new Date(value))
      .map((part) => [part.type, part.value]),
  );
  return translate("dateTime.fullDateTime", {
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    month: parts.month,
    year: parts.year,
  });
}

export function formatTransactionTime(
  value: string,
  options: { timeZone?: string } = {},
) {
  return new Intl.DateTimeFormat(transactionTimeLocale, {
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    timeZone: options.timeZone ?? serverFallbackTimeZone,
  }).format(new Date(value));
}

export function formatDateTimeLocalInputValue(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return `${date.getFullYear()}-${padDatePart(
    date.getMonth() + 1,
  )}-${padDatePart(date.getDate())}T${padDatePart(
    date.getHours(),
  )}:${padDatePart(date.getMinutes())}:${padDatePart(date.getSeconds())}`;
}

export function splitDateTimeLocalValue(value: string) {
  const [date = "", time = "", extra] = value.split("T");
  const normalizedTime = normalizeTransactionTimeValue(time);

  if (extra !== undefined || !isDateText(date) || !normalizedTime) {
    return { date: "", time: "" };
  }

  return {
    date,
    time: normalizedTime,
  };
}

export function composeTransactionDateTimeLocalValue(
  date: string,
  time: string,
) {
  const normalizedTime = normalizeTransactionTimeValue(time);

  if (!isDateText(date) || !normalizedTime) {
    return "";
  }

  return `${date}T${normalizedTime}`;
}

function getRelativeDateLabel(dateKey: string) {
  const current = new Date();
  const todayKey = getDateKeyFromParts(
    new Intl.DateTimeFormat(transactionTimeLocale, {
      day: "2-digit",
      month: "2-digit",
      timeZone: serverFallbackTimeZone,
      year: "numeric",
    }).formatToParts(current),
  );

  if (dateKey === todayKey) return translate("dateTime.today");
  if (dateKey === shiftDateKey(todayKey, -1))
    return translate("dateTime.yesterday");
  if (dateKey === shiftDateKey(todayKey, 1))
    return translate("dateTime.tomorrow");

  return null;
}

function getDateKeyFromParts(parts: Intl.DateTimeFormatPart[]) {
  const getPart = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
}

export function shiftDateKey(dateKey: string, delta: number) {
  const [yearText, monthText, dayText] = dateKey.split("-");
  const date = new Date(
    Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText) + delta),
  );

  return `${date.getUTCFullYear()}-${padDatePart(
    date.getUTCMonth() + 1,
  )}-${padDatePart(date.getUTCDate())}`;
}

function normalizeTransactionTimeValue(value: string) {
  const parts = value.split(":");

  if (
    parts.length === 2 &&
    isFixedDigits(parts[0], 2) &&
    isFixedDigits(parts[1], 2)
  ) {
    return `${value}:00`;
  }

  if (
    parts.length === 3 &&
    isFixedDigits(parts[0], 2) &&
    isFixedDigits(parts[1], 2) &&
    isFixedDigits(parts[2], 2)
  ) {
    return value;
  }

  return "";
}

export function isDateText(value: string) {
  const parts = value.split("-");

  if (
    parts.length !== 3 ||
    !isFixedDigits(parts[0], 4) ||
    !isFixedDigits(parts[1], 2) ||
    !isFixedDigits(parts[2], 2)
  ) {
    return false;
  }

  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (month < 1 || month > 12) return false;

  const daysInMonth = new Date(Number(parts[0]), month, 0).getDate();

  return day >= 1 && day <= daysInMonth;
}

function isMonthText(value: string) {
  const parts = value.split("-");

  return (
    parts.length === 2 &&
    isFixedDigits(parts[0], 4) &&
    isFixedDigits(parts[1], 2)
  );
}

function isFixedDigits(value: string | undefined, length: number) {
  if (value === undefined || value.length !== length) return false;

  return [...value].every(isDigit);
}

function isDigit(value: string) {
  return value >= "0" && value <= "9";
}

function padDatePart(value: number) {
  return String(value).padStart(2, "0");
}

export function getDateKeyInTimeZone(
  isoString: string,
  timeZone: string,
): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "2-digit",
    timeZone,
    year: "numeric",
  }).formatToParts(new Date(isoString));

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

function getDateStartUtcMs(dateKey: string, timeZone: string) {
  const [yearText, monthText, dayText] = dateKey.split("-");

  return getLocalDateStartUtcMs(
    Number(yearText),
    Number(monthText) - 1,
    Number(dayText),
    timeZone,
  );
}

function getMonthStartUtcIso(
  year: number,
  monthIndex: number,
  timeZone: string,
): string {
  return new Date(
    getLocalDateStartUtcMs(year, monthIndex, 1, timeZone),
  ).toISOString();
}

function getLocalDateStartUtcMs(
  year: number,
  monthIndex: number,
  day: number,
  timeZone: string,
) {
  // 以目标日期的 UTC 0 点作为探针，monthIndex 溢出时交给 Date.UTC 处理
  const probe = new Date(Date.UTC(year, monthIndex, day));

  const localParts = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    month: "2-digit",
    timeZone,
    year: "numeric",
  }).formatToParts(probe);

  const get = (type: string) =>
    Number(localParts.find((p) => p.type === type)?.value ?? "0");

  const localYear = get("year");
  const localMonth = get("month") - 1;
  const localDay = get("day");
  const localHour = get("hour") % 24;
  const localMinute = get("minute");

  // 将本地时间当作 UTC 时刻后，与实际 UTC 探针相减得到时区偏移
  const naiveLocalMs = Date.UTC(
    localYear,
    localMonth,
    localDay,
    localHour,
    localMinute,
  );
  const offsetMs = naiveLocalMs - probe.getTime();

  // 返回目标本地日期 0 点对应的 UTC 毫秒
  return Date.UTC(year, monthIndex, day) - offsetMs;
}

export function getNowDateTimeLocalValue() {
  const current = new Date();

  return `${current.getFullYear()}-${padDatePart(
    current.getMonth() + 1,
  )}-${padDatePart(current.getDate())}T${padDatePart(
    current.getHours(),
  )}:${padDatePart(current.getMinutes())}:${padDatePart(current.getSeconds())}`;
}
