import "server-only";

import type { AppLocale } from "../locales";
import type { LocaleMessages } from "../localeMessagesType";
import { enMessages } from "../messages/en";
import { jaMessages } from "../messages/ja";
import { zhCNMessages } from "../messages/zh-CN";

/**
 * 各语言的字典（#1148），只在服务端引入：浏览器只拿到当前语言的字典（见 LocaleProvider）。
 * 日语、英语还没翻译的模块先用简体中文。
 */
export const localeMessages: Record<AppLocale, LocaleMessages> = {
  "zh-CN": zhCNMessages,
  ja: { ...zhCNMessages, ...jaMessages },
  en: { ...zhCNMessages, ...enMessages },
};
