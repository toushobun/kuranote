import { useSyncExternalStore } from "react";

import type { HomeGreetingText } from "lib/homeGreeting/greetingCopy";
import {
  resolveHomeGreeting,
  type HomeGreetingContext,
} from "lib/homeGreeting/resolveHomeGreeting";

const lastSubtitleStorageKey = "kuranote:home-greeting:last-subtitle";

/** 同一份首页数据只挑一次，重新渲染时不换句子。 */
const selections = new WeakMap<HomeGreetingContext, HomeGreetingText>();

function readLastSubtitle() {
  try {
    return window.localStorage.getItem(lastSubtitleStorageKey);
  } catch {
    return null;
  }
}

function writeLastSubtitle(subtitle: string) {
  try {
    window.localStorage.setItem(lastSubtitleStorageKey, subtitle);
  } catch {
    // 无痕模式等无法写入时，只是可能连着两次出同一句。
  }
}

/** 按手机的时区和时间挑一句；有多句时随机换，但不和上一次打开时相同。 */
export function selectHomeGreeting(
  context: HomeGreetingContext,
  now: Date,
  timeZone: string,
  random: () => number = Math.random,
): HomeGreetingText {
  const candidate = resolveHomeGreeting(context, now, timeZone);
  const lastSubtitle = readLastSubtitle();
  const choices =
    candidate.subtitles.length > 1
      ? candidate.subtitles.filter((subtitle) => subtitle !== lastSubtitle)
      : candidate.subtitles;
  const subtitle = choices[Math.floor(random() * choices.length)] ?? "";
  writeLastSubtitle(subtitle);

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
