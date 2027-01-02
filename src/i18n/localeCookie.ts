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

// 新页面一侧的声明在 globals.css；旧页面只在切换语言时才声明，其他整页跳转不受影响。
const crossDocumentTransitionCss = "@view-transition{navigation:auto}";

/**
 * 写 cookie 后整页重新加载，让所有页面（含服务端渲染的文字）换成新语言。
 * 用 location.replace 而不是 reload：浏览器自带的跨页面过渡只作用于普通跳转，
 * 这样新旧页面会交叉淡入淡出（不支持的浏览器照常直接切换）。
 */
export function switchPageLocale(locale: AppLocale): void {
  writeLocaleCookie(locale);
  const style = document.createElement("style");
  style.media = "(prefers-reduced-motion: no-preference)";
  style.textContent = crossDocumentTransitionCss;
  document.head.append(style);
  window.location.replace(window.location.href);
}
