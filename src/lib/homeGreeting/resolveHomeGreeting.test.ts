import { describe, expect, it } from "vitest";

import {
  holidayGreetingCopy,
  homeGreetingDefault,
  timeSlotGreetings,
} from "config/homeGreetingMessages";

import { listHolidayOccurrences } from "./holidayCalendar";
import {
  getGreetingTimeSlotEnd,
  resolveHomeGreeting,
  type HomeGreetingContext,
} from "./resolveHomeGreeting";

const timeZone = "Asia/Tokyo";

/** 东京时间的某一时刻。 */
function tokyo(dateTime: string) {
  return new Date(`${dateTime}+09:00`);
}

function context(overrides: Partial<HomeGreetingContext> = {}) {
  return {
    enabled: true,
    firstEntryAt: null,
    holidays: listHolidayOccurrences(["CN", "JP", "US"], [2026, 2027]),
    lastEntryAt: null,
    ...overrides,
  } satisfies HomeGreetingContext;
}

describe("resolveHomeGreeting", () => {
  it("关闭时只显示默认语", () => {
    expect(
      resolveHomeGreeting(
        context({ enabled: false }),
        tokyo("2027-02-06T10:00:00"),
        timeZone,
      ),
    ).toEqual({
      emoji: homeGreetingDefault.emoji,
      subtitles: [homeGreetingDefault.subtitle],
      title: homeGreetingDefault.title,
    });
  });

  it("平日按 3 小时一段显示，大标题固定、小标题 5 句可选", () => {
    const morning = resolveHomeGreeting(
      context(),
      tokyo("2027-03-10T07:30:00"),
      timeZone,
    );
    const lateNight = resolveHomeGreeting(
      context(),
      tokyo("2027-03-10T02:00:00"),
      timeZone,
    );

    expect(morning).toBe(timeSlotGreetings[2]);
    expect(morning.title).toBe("早上好");
    expect(morning.subtitles).toHaveLength(5);
    expect(lateNight.title).toBe("夜猫子你好");
  });

  it("节日当天按时间段显示该节日的 2 句", () => {
    const greeting = resolveHomeGreeting(
      context(),
      tokyo("2027-02-06T20:00:00"),
      timeZone,
    );

    expect(greeting.title).toBe(holidayGreetingCopy.springFestival.title);
    expect(greeting.subtitles).toEqual(
      holidayGreetingCopy.springFestival.subtitles[6],
    );
  });

  it("没选的国家不显示节日", () => {
    const greeting = resolveHomeGreeting(
      context({ holidays: listHolidayOccurrences(["JP"], [2027]) }),
      tokyo("2027-02-06T10:00:00"),
      timeZone,
    );

    expect(greeting.title).toBe("上午好");
  });

  it("多天的节日每天都显示", () => {
    expect(
      resolveHomeGreeting(context(), tokyo("2027-05-04T10:00:00"), timeZone)
        .title,
    ).toBe(holidayGreetingCopy.goldenWeek.title);
  });

  it("记账满一年的那天显示周年", () => {
    const greeting = resolveHomeGreeting(
      context({ firstEntryAt: "2025-03-10T12:00:00+09:00" }),
      tokyo("2027-03-10T10:00:00"),
      timeZone,
    );

    expect(greeting.title).toBe("记账满 2 年啦");
  });

  it("自己 3 天以上没记时显示好久不见，2 天不算", () => {
    const now = tokyo("2027-03-10T10:00:00");

    expect(
      resolveHomeGreeting(
        context({ lastEntryAt: "2027-03-07T23:00:00+09:00" }),
        now,
        timeZone,
      ).title,
    ).toMatch(/好久不见|欢迎回来/);
    expect(
      resolveHomeGreeting(
        context({ lastEntryAt: "2027-03-08T00:00:00+09:00" }),
        now,
        timeZone,
      ).title,
    ).toBe("上午好");
  });

  it("从没记过账时不算好久不见", () => {
    // context() 默认没有记账记录。
    expect(
      resolveHomeGreeting(
        context({ lastEntryAt: null }),
        tokyo("2027-03-10T10:00:00"),
        timeZone,
      ).title,
    ).toBe("上午好");
  });

  it("大节日提前 2 周倒计时，小节日只提前 3 天以内", () => {
    expect(
      resolveHomeGreeting(context(), tokyo("2027-09-01T10:00:00"), timeZone),
    ).toMatchObject({
      subtitles: ["中秋节想怎么过？先想想", "想买的东西，先记进清单"],
      title: "离中秋节还有 2 周",
    });
    // 小标题跟着时间段换。
    expect(
      resolveHomeGreeting(context(), tokyo("2027-09-01T22:00:00"), timeZone)
        .subtitles,
    ).toEqual(["早点睡，中秋节就更近了", "数着日子，等中秋节"]);
    // 端午（6/9）提前 14 天不倒计时。
    expect(
      resolveHomeGreeting(context(), tokyo("2027-05-26T10:00:00"), timeZone)
        .title,
    ).toBe("上午好");
    expect(
      resolveHomeGreeting(context(), tokyo("2027-06-08T10:00:00"), timeZone)
        .title,
    ).toBe("明天就是端午节啦");
  });

  it("同一天有两个倒计时时显示更近的那个", () => {
    // 2027-02-03：离除夕（2/5）2 天、离春节（2/6）3 天。
    expect(
      resolveHomeGreeting(context(), tokyo("2027-02-03T10:00:00"), timeZone)
        .title,
    ).toBe("离除夕还有 2 天");
  });

  it("月初和月底显示月份问候", () => {
    expect(
      resolveHomeGreeting(context(), tokyo("2027-04-01T10:00:00"), timeZone)
        .title,
    ).toBe("新的一个月");
    expect(
      resolveHomeGreeting(context(), tokyo("2027-03-31T10:00:00"), timeZone)
        .title,
    ).toBe("这个月辛苦了");
  });

  it("按手机所在时区判断日期和时间", () => {
    // 东京 2027-02-06 01:00 = 纽约 2027-02-05 11:00（除夕上午）。
    expect(
      resolveHomeGreeting(
        context(),
        tokyo("2027-02-06T01:00:00"),
        "America/New_York",
      ).title,
    ).toBe(holidayGreetingCopy.chineseNewYearEve.title);
  });
});

describe("getGreetingTimeSlotEnd", () => {
  it("返回手机时区里当前 3 小时时间段结束的时刻", () => {
    expect(
      getGreetingTimeSlotEnd(tokyo("2027-03-10T07:30:15"), timeZone),
    ).toEqual(tokyo("2027-03-10T09:00:00"));
  });

  it("23 点所在时间段到次日 0 点结束", () => {
    expect(
      getGreetingTimeSlotEnd(tokyo("2027-03-10T23:59:59"), timeZone),
    ).toEqual(tokyo("2027-03-11T00:00:00"));
  });
});
