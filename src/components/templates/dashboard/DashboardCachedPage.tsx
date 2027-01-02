"use client";

import type { ComponentProps } from "react";

import { createCachedPage } from "lib/pageCache/createCachedPage";

import { DashboardTemplate } from "./Dashboard";

type Props = ComponentProps<typeof DashboardTemplate>;

// 首页本地缓存（#1171 追加）。
const dashboardCache = createCachedPage<
  Pick<Props, "deleteTransactionsAction" | "setupWizardActions">,
  Pick<Props, "data" | "greeting" | "recurringReminders" | "setupInProgress">
>("dashboard", DashboardTemplate);

export function DashboardCachedView(
  props: ComponentProps<typeof dashboardCache.CachedPageView>,
) {
  return <dashboardCache.CachedPageView {...props} />;
}

export function DashboardCachedFallback(
  props: ComponentProps<typeof dashboardCache.CachedPageFallback>,
) {
  return <dashboardCache.CachedPageFallback {...props} />;
}
