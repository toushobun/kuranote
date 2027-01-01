import {
  entryAnniversaryGreeting,
  formatHolidayCountdownSubtitles,
  formatHolidayCountdownTitle,
  getHolidayGreetingCopy,
  homeGreetingTimeSlotCount,
  getLongAbsenceGreetings,
  getTimeSlotGreetings,
  type HolidayCountdownDays,
  type HomeGreetingText,
} from "lib/homeGreeting/greetingCopy";
import { translate } from "i18n/translate";
import type { HolidayOccurrence } from "lib/homeGreeting/holidayCalendar";
import { getDateKeyInTimeZone, shiftDateKey } from "utils/transactions";

/** 首页问候语需要的数据；节日已按用户选的国家筛好。 */
export type HomeGreetingContext = {
  enabled: boolean;
  firstEntryAt: string | null;
  holidays: readonly HolidayOccurrence[];
  lastEntryAt: string | null;
};

/** 大标题固定，小标题从 subtitles 里挑一句。 */
export type HomeGreetingCandidate = Omit<HomeGreetingText, "subtitle"> & {
  subtitles: readonly string[];
};

/** 自己多少天没记账算「好久不见」。 */
const longAbsenceDays = 3;

function single(text: HomeGreetingText): HomeGreetingCandidate {
  return { emoji: text.emoji, subtitles: [text.subtitle], title: text.title };
}

function daysBetween(fromDateKey: string, toDateKey: string) {
  return Math.round(
    (Date.parse(`${toDateKey}T00:00:00Z`) -
      Date.parse(`${fromDateKey}T00:00:00Z`)) /
      86_400_000,
  );
}

function getHourInTimeZone(now: Date, timeZone: string) {
  const hour = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(now);
  return Number(hour) % 24;
}

/** 按日期挑一句，同一天内固定（用于没有随机的场合，例如两句「好久不见」）。 */
function byDate(dateKey: string, count: number) {
  return Math.abs(daysBetween("2000-01-01", dateKey)) % count;
}

/**
 * 按优先级取第一个符合的问候：节日当天 → 记账周年 → 好几天没记 → 节日倒计时 →
 * 月初 / 月底 → 时间段。关闭功能时只显示默认语。
 */
export function resolveHomeGreeting(
  context: HomeGreetingContext,
  now: Date,
  timeZone: string,
): HomeGreetingCandidate {
  if (!context.enabled)
    return single({
      emoji: translate("homeGreeting.default.emoji"),
      subtitle: translate("homeGreeting.default.subtitle"),
      title: translate("homeGreeting.default.title"),
    });

  const todayKey = getDateKeyInTimeZone(now.toISOString(), timeZone);
  const slot = Math.min(
    Math.floor(getHourInTimeZone(now, timeZone) / 3),
    homeGreetingTimeSlotCount - 1,
  );

  const holidayToday = context.holidays.find((holiday) => {
    const offset = daysBetween(holiday.startDateKey, todayKey);
    return offset >= 0 && offset < holiday.days;
  });
  if (holidayToday) {
    const copy = getHolidayGreetingCopy()[holidayToday.key];
    return {
      emoji: copy.emoji,
      subtitles: copy.subtitles[slot],
      title: copy.title,
    };
  }

  if (context.firstEntryAt) {
    const firstKey = getDateKeyInTimeZone(context.firstEntryAt, timeZone);
    const years = Number(todayKey.slice(0, 4)) - Number(firstKey.slice(0, 4));
    if (years >= 1 && firstKey.slice(5) === todayKey.slice(5)) {
      return {
        emoji: entryAnniversaryGreeting.emoji,
        subtitles: entryAnniversaryGreeting.subtitles[slot],
        title: entryAnniversaryGreeting.title(years),
      };
    }
  }

  if (context.lastEntryAt) {
    const lastKey = getDateKeyInTimeZone(context.lastEntryAt, timeZone);
    if (daysBetween(lastKey, todayKey) >= longAbsenceDays) {
      const greetings = getLongAbsenceGreetings();
      return single(greetings[byDate(todayKey, greetings.length)]);
    }
  }

  const countdown = context.holidays
    .flatMap((holiday) => {
      const daysBefore = daysBetween(todayKey, holiday.startDateKey);
      const node = holiday.countdownDays.find((days) => days === daysBefore);
      return node ? [{ daysBefore: node, holiday }] : [];
    })
    .reduce<{
      daysBefore: HolidayCountdownDays;
      holiday: HolidayOccurrence;
    } | null>(
      (nearest, current) =>
        nearest && nearest.daysBefore <= current.daysBefore ? nearest : current,
      null,
    );
  if (countdown) {
    const copy = getHolidayGreetingCopy()[countdown.holiday.key];
    return {
      emoji: copy.emoji,
      subtitles: formatHolidayCountdownSubtitles(copy.name)[slot],
      title: formatHolidayCountdownTitle(copy.name, countdown.daysBefore),
    };
  }

  if (todayKey.endsWith("-01"))
    return single({
      emoji: translate("homeGreeting.monthStartGreeting.emoji"),
      subtitle: translate("homeGreeting.monthStartGreeting.subtitle"),
      title: translate("homeGreeting.monthStartGreeting.title"),
    });
  if (shiftDateKey(todayKey, 1).endsWith("-01")) {
    return single({
      emoji: translate("homeGreeting.monthEndGreeting.emoji"),
      subtitle: translate("homeGreeting.monthEndGreeting.subtitle"),
      title: translate("homeGreeting.monthEndGreeting.title"),
    });
  }

  return getTimeSlotGreetings()[slot];
}
