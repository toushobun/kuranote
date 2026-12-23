import { unstable_rethrow } from "next/navigation";

import { serverFallbackTimeZone } from "config/dateTime";
import { createRequestContainer } from "internal/container";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { listHolidayOccurrences } from "lib/homeGreeting/holidayCalendar";
import type { HomeGreetingContext } from "lib/homeGreeting/resolveHomeGreeting";
import { getDateKeyInTimeZone } from "utils/transactions";

/** 读取失败时只显示默认语，不影响首页其他内容。 */
const fallbackContext: HomeGreetingContext = {
  enabled: false,
  firstEntryAt: null,
  holidays: [],
  lastEntryAt: null,
};

/**
 * 首页问候语：本人的问候语设置、亲手记账的最早 / 最近时间，以及所选国家前后一年的节日。
 * 当天是哪一天、几点由浏览器按手机时区判断，这里只备好前后一年的节日。
 */
export async function loadHomeGreetingContext(): Promise<HomeGreetingContext> {
  try {
    const dependencies = await createServerRequestDependencies();
    const userService = createRequestContainer(dependencies).user.service;
    const profile = await userService.getCurrentProfile();
    if (!profile.homeGreetingEnabled) return fallbackContext;

    const entrySpan = await userService.getOwnEntryTimeSpan();
    const year = Number(
      getDateKeyInTimeZone(
        new Date().toISOString(),
        serverFallbackTimeZone,
      ).slice(0, 4),
    );

    return {
      enabled: true,
      firstEntryAt: entrySpan.firstCreatedAt,
      holidays: listHolidayOccurrences(profile.homeGreetingHolidayCountries, [
        year - 1,
        year,
        year + 1,
      ]),
      lastEntryAt: entrySpan.lastCreatedAt,
    };
  } catch (error) {
    // 登录跳转、动态渲染标记等 Next.js 内部信号照常抛出。
    unstable_rethrow(error);
    console.error("[user] home greeting context load failed", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return fallbackContext;
  }
}
