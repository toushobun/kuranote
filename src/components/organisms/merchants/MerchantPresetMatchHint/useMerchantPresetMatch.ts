"use client";

import { useEffect, useState } from "react";

import type { MerchantNameCheck } from "internal/merchant";
import type { MerchantPresetMatchAction } from "types/merchants";
import { normalizeSearchText } from "utils/merchants";

const matchDelayMs = 300;

/** 名称输入框右侧/下方显示的检查结果。 */
export type MerchantNameStatus =
  | "available"
  | "checking"
  | "exists"
  | "preset"
  | null;

/**
 * 新增商家时边输入边检查名称（#1505）：一输入就显示检查中，停止输入一会儿再查。
 * 已有同名商家 → exists；对上还没添加的预设 → 返回 match 显示提醒卡片；
 * 都没有 → available。点过 × 或已经填进表单的预设不再提醒，按可以新增显示。
 */
export function useMerchantPresetMatch(
  name: string,
  matchAction: MerchantPresetMatchAction | undefined,
) {
  const [result, setResult] = useState<{
    check: MerchantNameCheck | null;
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
      void matchAction(name.trim()).then((check) => {
        if (!cancelled) setResult({ check, name: normalized });
      });
    }, matchDelayMs);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // 只按规范化后的名称重新查，前后空白变化不重复请求。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchAction, normalized]);

  const current = result?.name === normalized ? result : null;
  const preset = current?.check?.preset ?? null;
  const match = preset && !hiddenKeys.has(preset.key) ? preset : null;
  const status: MerchantNameStatus =
    !matchAction || !normalized
      ? null
      : !current
        ? "checking"
        : !current.check
          ? null
          : current.check.exists
            ? "exists"
            : match
              ? "preset"
              : "available";

  return {
    match,
    status,
    hide(key: string) {
      setHiddenKeys((keys) => new Set(keys).add(key));
    },
  };
}
