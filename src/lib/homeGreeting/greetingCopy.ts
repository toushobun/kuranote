import { translate } from "i18n/translate";
import type { AppMessages } from "i18n/messages/zh-CN";

/** 一天分成 8 段，每段 3 小时，从 0 点开始：0–3、3–6、…、21–24 点。 */
export const homeGreetingTimeSlotCount = 8;

/** 每段时间的小标题；节日每段 2 句，平日每段 5 句。 */
type TimeSlotSubtitles<T extends readonly string[]> = readonly [
  T,
  T,
  T,
  T,
  T,
  T,
  T,
  T,
];

/** 显示在首页的一句问候：大标题后面跟一个 emoji，下方是小标题。 */
export type HomeGreetingText = {
  emoji: string;
  subtitle: string;
  title: string;
};

export type HolidayGreetingCopy = {
  emoji: string;
  /** 倒计时里用的节日名，例如「离春节还有 3 天」。 */
  name: string;
  subtitles: TimeSlotSubtitles<readonly [string, string]>;
  title: string;
};

type HomeGreetingMessages = AppMessages["homeGreeting"];

export type HolidayKey = keyof HomeGreetingMessages["holidays"];

/** 平日按时间段：大标题固定，小标题 5 句轮换。 */
export function getTimeSlotGreetings(): readonly {
  emoji: string;
  subtitles: readonly string[];
  title: string;
}[] {
  return translate.raw("homeGreeting.timeSlots");
}

export function getHolidayGreetingCopy(): Record<
  HolidayKey,
  HolidayGreetingCopy
> {
  return translate.raw("homeGreeting.holidays");
}

export const entryAnniversaryGreeting = {
  get emoji() {
    return translate("homeGreeting.entryAnniversary.emoji");
  },
  get subtitles(): TimeSlotSubtitles<readonly [string, string]> {
    return translate.raw("homeGreeting.entryAnniversary.subtitles");
  },
  title: (years: number) =>
    translate("homeGreeting.entryAnniversary.title", { years: String(years) }),
};

/** 倒计时提前的天数：1 个月、2 周、1 周、3 天、2 天、1 天。 */
export const holidayCountdownDayOptions = [30, 14, 7, 3, 2, 1] as const;

export type HolidayCountdownDays = (typeof holidayCountdownDayOptions)[number];

const countdownSlotKeys = [
  "slot0",
  "slot1",
  "slot2",
  "slot3",
  "slot4",
  "slot5",
  "slot6",
  "slot7",
] as const satisfies readonly (keyof HomeGreetingMessages["countdown"]["subtitles"])[];

/** 倒计时的小标题：所有节日共用，按时间段每段 2 句轮换。 */
export function formatHolidayCountdownSubtitles(
  name: string,
): TimeSlotSubtitles<readonly [string, string]> {
  const [slot0, slot1, slot2, slot3, slot4, slot5, slot6, slot7] =
    countdownSlotKeys.map(
      (key) =>
        [
          translate(`homeGreeting.countdown.subtitles.${key}.first`, { name }),
          translate(`homeGreeting.countdown.subtitles.${key}.second`, { name }),
        ] as const,
    );
  return [slot0, slot1, slot2, slot3, slot4, slot5, slot6, slot7];
}

export function formatHolidayCountdownTitle(
  name: string,
  daysBefore: HolidayCountdownDays,
) {
  return translate("homeGreeting.countdown.title", {
    days: String(daysBefore),
    name,
  });
}

export function getLongAbsenceGreetings(): readonly HomeGreetingText[] {
  return translate.raw("homeGreeting.longAbsence");
}
