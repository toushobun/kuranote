import type { TransactionFilters } from "types/transactions";
import { normalizeMonth, shiftMonth } from "utils/transactions";

import type { TransactionFilterDatePreset } from "./transactionFilterConfig";
import { translate } from "i18n/translate";

type DateRange = Pick<TransactionFilters, "dateFrom" | "dateTo">;

/** 日期快捷选项对应的开始 / 结束日期（#1310），按账本所在时区的本月计算。 */
export function getDatePresetRange(
  preset: Exclude<TransactionFilterDatePreset, "custom">,
  currentMonth = normalizeMonth(),
): DateRange {
  if (preset === "all") return { dateFrom: undefined, dateTo: undefined };
  if (preset === "thisYear") {
    const year = currentMonth.slice(0, 4);
    return { dateFrom: `${year}-01-01`, dateTo: `${year}-12-31` };
  }
  return getMonthDateRange(
    preset === "thisMonth" ? currentMonth : shiftMonth(currentMonth, -1),
  );
}

/** 当前日期范围对应的快捷选项；对不上任何快捷选项时是「自定义」。 */
export function detectDatePreset(
  range: DateRange,
  currentMonth = normalizeMonth(),
): TransactionFilterDatePreset {
  const presets = ["all", "thisMonth", "lastMonth", "thisYear"] as const;
  return (
    presets.find((preset) => {
      const presetRange = getDatePresetRange(preset, currentMonth);
      return (
        presetRange.dateFrom === range.dateFrom &&
        presetRange.dateTo === range.dateTo
      );
    }) ?? "custom"
  );
}

/** 明细页条件标签显示的日期范围：整月 / 整年显示成月份 / 年份。 */
export function formatDateRangeLabel({ dateFrom, dateTo }: DateRange) {
  if (dateFrom && dateTo) {
    const month = dateFrom.slice(0, 7);
    const wholeMonth = getMonthDateRange(month);
    if (wholeMonth.dateFrom === dateFrom && wholeMonth.dateTo === dateTo) {
      return translate("dateTime.yearMonth", {
        month: String(Number(month.slice(5))),
        year: month.slice(0, 4),
      });
    }
    const year = dateFrom.slice(0, 4);
    if (dateFrom === `${year}-01-01` && dateTo === `${year}-12-31`) {
      return translate("dateTime.year", { year });
    }
  }
  return `${formatDate(dateFrom) ?? translate("transactionUi.transactionFilterDates.rangeStart")}〜${formatDate(dateTo) ?? translate("transactionUi.transactionFilterDates.rangeEnd")}`;
}

/** 某月（YYYY-MM）的第一天到最后一天。 */
export function getMonthDateRange(month: string): Required<DateRange> {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return { dateFrom: `${month}-01`, dateTo: `${month}-${lastDay}` };
}

function formatDate(date: string | undefined) {
  return date?.replaceAll("-", "/");
}
