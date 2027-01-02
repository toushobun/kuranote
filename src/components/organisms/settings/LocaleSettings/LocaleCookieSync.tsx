"use client";

import { useEffect } from "react";

import { switchPageLocale } from "i18n/localeCookie";
import type { AppLocale } from "i18n/locales";

const syncedKey = "kuranote-locale-synced";

/**
 * 账号里保存的语言和这次渲染用的语言不一致时（换了设备、清过 cookie 等），
 * 写 cookie 后重新加载一次（#1148）。写不进 cookie 的浏览器只试一次，避免反复重新加载。
 */
export function LocaleCookieSync({ locale }: { locale: AppLocale }) {
  useEffect(() => {
    if (window.sessionStorage.getItem(syncedKey) === locale) return;
    window.sessionStorage.setItem(syncedKey, locale);
    switchPageLocale(locale);
  }, [locale]);

  return null;
}
