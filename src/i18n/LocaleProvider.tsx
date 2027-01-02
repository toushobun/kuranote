"use client";

import type { ReactNode } from "react";

import { defaultLocale, type AppLocale } from "./locales";
import type { LocaleMessages } from "./localeMessagesType";
import { setI18nRuntime } from "./translate";

type LocaleProviderProps = {
  children: ReactNode;
  locale: AppLocale;
  /** 简体中文以外的语言才传：简体中文字典已经打包在浏览器里。 */
  messages?: LocaleMessages;
};

/**
 * 浏览器里 translate() 用的语言（#1148）。换语言时整页重新加载，
 * 所以渲染时注册一次即可；服务端渲染由 instrumentation 注册的按请求的语言处理。
 */
export function LocaleProvider({
  children,
  locale,
  messages,
}: LocaleProviderProps) {
  if (typeof window !== "undefined") {
    setI18nRuntime({
      getLocale: () => locale,
      getMessages: (target) =>
        target === locale && locale !== defaultLocale ? messages : undefined,
    });
  }

  return children;
}
