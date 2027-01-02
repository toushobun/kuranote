"use client";

import type { ComponentProps } from "react";

import { createCachedPage } from "lib/pageCache/createCachedPage";

import { SettingsTemplate } from "./Settings";

// 「我的」本地缓存（#1171 追加）：个人卡片和当前账本名。
const settingsCache = createCachedPage<
  Record<never, never>,
  ComponentProps<typeof SettingsTemplate>
>("settings", SettingsTemplate);

export function SettingsCachedView(
  props: ComponentProps<typeof settingsCache.CachedPageView>,
) {
  return <settingsCache.CachedPageView {...props} />;
}

export function SettingsCachedFallback(
  props: ComponentProps<typeof settingsCache.CachedPageFallback>,
) {
  return <settingsCache.CachedPageFallback {...props} />;
}
