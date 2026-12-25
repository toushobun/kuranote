import { useSyncExternalStore } from "react";

import type { HomeGreetingText } from "config/homeGreetingMessages";
import {
  getGreetingTimeSlotEnd,
  resolveHomeGreeting,
  type HomeGreetingContext,
} from "lib/homeGreeting/resolveHomeGreeting";

const lastSubtitleStorageKey = "kuranote:home-greeting:last-subtitle";
// 预先挑好的「下次打开时的问候语」，首页加载画面直接显示它。
const nextGreetingStorageKey = "kuranote:home-greeting:next";

type StoredNextGreeting = HomeGreetingText & { expiresAt: number };

/** 同一份首页数据只挑一次，重新渲染时不换句子。 */
const selections = new WeakMap<HomeGreetingContext, HomeGreetingText>();

function readStorage(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 无痕模式等无法写入时，只是可能连着两次出同一句、加载画面不显示问候语。
  }
}

function parseNextGreeting(raw: string | null): StoredNextGreeting | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === "object" &&
      value !== null &&
      "emoji" in value &&
      "subtitle" in value &&
      "title" in value &&
      "expiresAt" in value &&
      typeof value.emoji === "string" &&
      typeof value.subtitle === "string" &&
      typeof value.title === "string" &&
      typeof value.expiresAt === "number"
    ) {
      return {
        emoji: value.emoji,
        expiresAt: value.expiresAt,
        subtitle: value.subtitle,
        title: value.title,
      };
    }
  } catch {
    // 内容损坏时当作没有。
  }
  return null;
}

function pickRandom(
  subtitles: readonly string[],
  exclude: string | null,
  random: () => number,
) {
  const choices =
    subtitles.length > 1
      ? subtitles.filter((subtitle) => subtitle !== exclude)
      : subtitles;
  return choices[Math.floor(random() * choices.length)] ?? "";
}

/**
 * 按手机的时区和时间挑一句；有多句时随机换，但不和上一次打开时相同。
 * 加载画面已显示的「下次问候语」仍符合当前情况时沿用它，避免加载完换字；
 * 同时预先挑好下一次打开时的问候语。
 */
export function selectHomeGreeting(
  context: HomeGreetingContext,
  now: Date,
  timeZone: string,
  random: () => number = Math.random,
): HomeGreetingText {
  const candidate = resolveHomeGreeting(context, now, timeZone);
  const prepared = parseNextGreeting(readStorage(nextGreetingStorageKey));
  const subtitle =
    prepared &&
    prepared.expiresAt > now.getTime() &&
    prepared.title === candidate.title &&
    prepared.emoji === candidate.emoji &&
    candidate.subtitles.includes(prepared.subtitle)
      ? prepared.subtitle
      : pickRandom(
          candidate.subtitles,
          readStorage(lastSubtitleStorageKey),
          random,
        );
  writeStorage(lastSubtitleStorageKey, subtitle);

  const next: StoredNextGreeting = {
    emoji: candidate.emoji,
    expiresAt: getGreetingTimeSlotEnd(now, timeZone).getTime(),
    subtitle: pickRandom(candidate.subtitles, subtitle, random),
    title: candidate.title,
  };
  writeStorage(nextGreetingStorageKey, JSON.stringify(next));

  return { emoji: candidate.emoji, subtitle, title: candidate.title };
}

function subscribe() {
  return () => {};
}

/**
 * 问候语取决于手机的时区和时间，服务端渲染时还不知道，所以只在浏览器里决定；
 * 服务端与首次水合时（以及没有账本时）返回 null。
 */
export function useHomeGreeting(
  context: HomeGreetingContext | null,
): HomeGreetingText | null {
  return useSyncExternalStore(
    subscribe,
    () => {
      if (!context) return null;
      const cached = selections.get(context);
      if (cached) return cached;
      const selected = selectHomeGreeting(
        context,
        new Date(),
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      );
      selections.set(context, selected);
      return selected;
    },
    () => null,
  );
}

let preparedSnapshot: { raw: string | null; value: HomeGreetingText | null } = {
  raw: null,
  value: null,
};

function readPreparedGreeting(): HomeGreetingText | null {
  const raw = readStorage(nextGreetingStorageKey);
  if (raw !== preparedSnapshot.raw) {
    const next = parseNextGreeting(raw);
    preparedSnapshot = {
      raw,
      value: next
        ? { emoji: next.emoji, subtitle: next.subtitle, title: next.title }
        : null,
    };
  }
  const next = parseNextGreeting(raw);
  return next && next.expiresAt > Date.now() ? preparedSnapshot.value : null;
}

/** 首页加载画面用：上次预先挑好、且还没过时间段的问候语；没有时返回 null。 */
export function usePreparedHomeGreeting(): HomeGreetingText | null {
  return useSyncExternalStore(subscribe, readPreparedGreeting, () => null);
}
