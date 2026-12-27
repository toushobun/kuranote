"use client";

import { useEffect, useRef, useState } from "react";

import { importBatchSize } from "internal/dataImport";

/** 两次进度更新之间，进度条每隔这么久往前补一点（与进度条自带的过渡时长一致）。 */
export const smoothImportProgressTickMilliseconds = 400;
/** 按最近几次进度变化估算速度。 */
const recentSampleCount = 4;
/** 补间先按估算速度匀速走到下一次更新预计增量的这个比例，之后逐渐放慢。 */
const linearShare = 0.8;
/** 补间最多走到下一次更新预计增量的这个比例，不超过真实进度太多。 */
const maxShare = 0.95;

export type ImportProgressSample = { at: number; processed: number };

/**
 * 按最近几次进度变化的速度，推算两次更新之间进度条该显示到哪里（#1249）。
 * 只是显示用：先匀速前进，接近下一次更新的预计增量时放慢，不会超过它，也不超过总数。
 */
export function predictImportProgress(
  samples: readonly ImportProgressSample[],
  now: number,
  total: number,
) {
  const last = samples.at(-1);
  if (!last) return 0;
  const first = samples[0];
  if (samples.length < 2 || last.at <= first.at) return last.processed;

  const rate = (last.processed - first.processed) / (last.at - first.at);
  // 下一次更新预计增加多少：最近几次里最大的一步，至少一批。
  let gap = importBatchSize;
  for (let index = 1; index < samples.length; index += 1) {
    gap = Math.max(
      gap,
      samples[index].processed - samples[index - 1].processed,
    );
  }
  const expected = rate * Math.max(0, now - last.at);
  const linearLimit = gap * linearShare;
  const easeRange = gap * (maxShare - linearShare);
  const advance =
    expected <= linearLimit
      ? expected
      : linearLimit +
        easeRange * (1 - Math.exp(-(expected - linearLimit) / easeRange));
  return Math.min(total, last.processed + advance);
}

/**
 * 导入中让进度条在两次进度更新之间平滑前进（#1249）；不导入时直接显示真实进度。
 * 笔数文字仍显示真实值，这里只给进度条用。进度条不会往回退。
 */
export function useSmoothImportProgress({
  live,
  processed,
  total,
}: {
  live: boolean;
  processed: number;
  total: number;
}) {
  const samplesRef = useRef<ImportProgressSample[]>([]);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!live) {
      samplesRef.current = [];
      return;
    }
    const samples = samplesRef.current;
    if (samples.at(-1)?.processed === processed) return;
    samplesRef.current = [...samples, { at: Date.now(), processed }].slice(
      -recentSampleCount,
    );
  }, [live, processed]);

  useEffect(() => {
    if (!live) return;
    // 重新开始导入（例如重试失败的笔数）时从真实进度重新算，不沿用上一次显示的位置。
    let restarted = true;
    const timer = window.setInterval(() => {
      const predicted = predictImportProgress(
        samplesRef.current,
        Date.now(),
        total,
      );
      setShown((current) =>
        restarted ? predicted : Math.max(current, predicted),
      );
      restarted = false;
    }, smoothImportProgressTickMilliseconds);
    return () => window.clearInterval(timer);
  }, [live, total]);

  return live ? Math.max(shown, processed) : processed;
}
