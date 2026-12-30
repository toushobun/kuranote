"use client";

import { useSyncExternalStore } from "react";

import { routePaths } from "config/paths";

const storageKey = "kuranote:last-transaction-list";
const changeEvent = "kuranote:last-transaction-list-change";

type StoredListHref = { href: string; ledgerId: string };

/**
 * 记下明细页当前的筛选与分组网址（#1279）：切到别的页面后点底部导航「明细」回来时照旧显示。
 * 按账本分开记（换账本后不沿用别的账本的筛选），存在 sessionStorage（关掉 App 后不保留）。
 */
export function rememberTransactionListHref(ledgerId: string, href: string) {
  try {
    const value = JSON.stringify({ href, ledgerId } satisfies StoredListHref);
    if (globalThis.sessionStorage?.getItem(storageKey) === value) return;
    globalThis.sessionStorage?.setItem(storageKey, value);
    globalThis.dispatchEvent?.(new Event(changeEvent));
  } catch {
    // 存储不可用（隐私模式等）时只是不保留。
  }
}

/** 底部导航「明细」要打开的网址：当前账本记过筛选时用它，否则用 fallback。 */
export function useLastTransactionListHref(
  ledgerId: string | null,
  fallback: string,
) {
  const stored = useSyncExternalStore(subscribe, readStored, () => null);
  if (!ledgerId || !stored) return fallback;
  const parsed = parseStored(stored);
  if (parsed?.ledgerId !== ledgerId) return fallback;
  // 只接受明细页本身的网址。
  return parsed.href.split("?", 1)[0] === routePaths.transactions
    ? parsed.href
    : fallback;
}

function subscribe(listener: () => void) {
  globalThis.addEventListener?.(changeEvent, listener);
  return () => globalThis.removeEventListener?.(changeEvent, listener);
}

function readStored() {
  try {
    return globalThis.sessionStorage?.getItem(storageKey) ?? null;
  } catch {
    return null;
  }
}

function parseStored(value: string): StoredListHref | null {
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "href" in parsed &&
      "ledgerId" in parsed &&
      typeof parsed.href === "string" &&
      typeof parsed.ledgerId === "string"
    ) {
      return { href: parsed.href, ledgerId: parsed.ledgerId };
    }
  } catch {
    // 内容损坏时当作没有。
  }
  return null;
}
