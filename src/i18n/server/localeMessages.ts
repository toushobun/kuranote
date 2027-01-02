import "server-only";

import type { AppLocale } from "../locales";
import type { LocaleMessages } from "../localeMessagesType";
import { zhCNMessages } from "../messages/zh-CN";

/**
 * 各语言的字典（#1148），只在服务端引入：浏览器只拿到当前语言的字典（见 LocaleProvider）。
 */
export const localeMessages: Partial<Record<AppLocale, LocaleMessages>> = {
  "zh-CN": zhCNMessages,
};
