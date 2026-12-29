"use client";

import { useEffect, useState } from "react";

import type { MerchantPresetMatch } from "internal/merchant";
import type { MerchantPresetMatchAction } from "types/merchants";
import { normalizeSearchText } from "utils/merchants";

const matchDelayMs = 300;

/**
 * 新增商家时名称对上还没添加的预设商家（#1505）。停止输入一会儿再查；
 * 点过 × 或已经填进表单的预设不再提醒。
 */
export function useMerchantPresetMatch(
  name: string,
  matchAction: MerchantPresetMatchAction | undefined,
) {
  const [result, setResult] = useState<{
    match: MerchantPresetMatch | null;
    name: string;
  } | null>(null);
  const [hiddenKeys, setHiddenKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const normalized = normalizeSearchText(name);

  useEffect(() => {
    if (!matchAction || !normalized) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void matchAction(name.trim()).then((match) => {
        if (!cancelled) setResult({ match, name: normalized });
      });
    }, matchDelayMs);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // 只按规范化后的名称重新查，前后空白变化不重复请求。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchAction, normalized]);

  const match =
    result?.name === normalized &&
    result.match &&
    !hiddenKeys.has(result.match.key)
      ? result.match
      : null;

  return {
    match,
    hide(key: string) {
      setHiddenKeys((current) => new Set(current).add(key));
    },
  };
}
