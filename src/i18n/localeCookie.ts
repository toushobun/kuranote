import { localeCookieName, type AppLocale } from "./locales";

const oneYearSeconds = 60 * 60 * 24 * 365;

/**
 * 在浏览器里写语言 cookie（#1148）。之后的请求按它渲染；
 * 语言的主数据在账号里，cookie 只是渲染时用的缓存。
 */
export function writeLocaleCookie(locale: AppLocale): void {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${localeCookieName}=${locale}; path=/; max-age=${oneYearSeconds}; samesite=lax${secure}`;
}

/** 写 cookie 后整页重新加载，让所有页面（含服务端渲染的文字）换成新语言。 */
export function switchPageLocale(locale: AppLocale): void {
  writeLocaleCookie(locale);
  window.location.reload();
}
