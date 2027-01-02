import "server-only";

import { workUnitAsyncStorage } from "next/dist/server/app-render/work-unit-async-storage.external";

import { localeCookieName, resolveLocale, type AppLocale } from "../locales";
import { setI18nRuntime } from "../translate";
import { localeMessages } from "./localeMessages";

/**
 * 当前请求的语言：cookie → 浏览器语言 → 默认。
 * translate() 是同步函数，拿不到 `await cookies()`，所以直接读 Next.js 的请求上下文；
 * 服务端组件、客户端组件的服务端渲染、Server Action、Route Handler 都在同一个上下文里。
 * 没有请求（构建时预渲染等）时按默认语言。
 */
export function getRequestLocale(): AppLocale {
  const store = workUnitAsyncStorage.getStore();
  if (store?.type !== "request") return resolveLocale({});

  return resolveLocale({
    acceptLanguage: store.headers.get("accept-language"),
    cookieLocale: store.cookies.get(localeCookieName)?.value,
  });
}

/** 服务端启动时注册（instrumentation.ts）。 */
export function registerServerI18nRuntime(): void {
  setI18nRuntime({
    getLocale: getRequestLocale,
    getMessages: (locale) => localeMessages[locale],
  });
}
