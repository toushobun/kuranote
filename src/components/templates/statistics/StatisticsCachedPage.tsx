"use client";

import type { ComponentProps } from "react";

import { createCachedPage } from "lib/pageCache/createCachedPage";

import { StatisticsTemplate } from "./Statistics";

// 统计页本地缓存（#1171 追加）：按网址里的月份、收支方向、排行页签各存一份；
// 右上角是月份切换，「获取最新信息」放在标题旁。
const statisticsCache = createCachedPage<
  Record<never, never>,
  ComponentProps<typeof StatisticsTemplate>
>("statistics", StatisticsTemplate, { indicator: "inline" });

export function StatisticsCachedView(
  props: ComponentProps<typeof statisticsCache.CachedPageView>,
) {
  return <statisticsCache.CachedPageView {...props} />;
}

export function StatisticsCachedFallback(
  props: ComponentProps<typeof statisticsCache.CachedPageFallback>,
) {
  return <statisticsCache.CachedPageFallback {...props} />;
}
