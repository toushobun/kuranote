import type { Options as ConfettiOptions } from "canvas-confetti";

import { theme } from "theme/theme";
import { userThemeTokens, type UserThemeKey } from "theme/userThemeTokens";
import { prefersReducedMotion } from "utils/prefersReducedMotion";

/**
 * 庆祝礼花的放法：
 * - sideCannons：从屏幕左右下方两侧斜向上喷出（整屏完成页）。
 * - burst：从指定位置向四周散开一小束（插画等局部）。
 */
export type CelebrationPattern = "sideCannons" | "burst";

/** 画面内的相对位置，0～1，左上为原点。 */
export type CelebrationOrigin = { x: number; y: number };

type LaunchCelebrationOptions = {
  pattern: CelebrationPattern;
  themeKey: UserThemeKey;
  /** burst 的中心位置；sideCannons 不使用。 */
  origin?: CelebrationOrigin;
  /** 调用后等待多久再开始放（毫秒）。 */
  delay?: number;
};

type CelebrationShot = { delay: number; options: ConfettiOptions };

/** 礼花颜色：当前主题强调色三档，加上金币色与爱心粉，随主题自动变化。 */
export function getCelebrationColors(themeKey: UserThemeKey): string[] {
  const { palette, semantic } = userThemeTokens[themeKey];
  return [
    palette.accent,
    palette.accentLight,
    palette.accentDeep,
    semantic.warning,
    semantic.warningBg,
    semantic.expense,
  ];
}

/** 各放法的每一发（粒子总数控制在 150 以内，约 1.5 秒落完）。 */
export function getCelebrationShots(
  pattern: CelebrationPattern,
  colors: string[],
  origin: CelebrationOrigin = { x: 0.5, y: 0.5 },
): CelebrationShot[] {
  const base: ConfettiOptions = { colors, scalar: 0.9, ticks: 220 };
  if (pattern === "burst") {
    return [
      {
        delay: 0,
        options: {
          ...base,
          gravity: 0.9,
          origin,
          particleCount: 70,
          spread: 100,
          startVelocity: 32,
          ticks: 180,
        },
      },
    ];
  }
  const cannon = (
    side: "left" | "right",
    wave: { particleCount: number; spread: number; startVelocity: number },
  ): ConfettiOptions => ({
    ...base,
    ...wave,
    angle: side === "left" ? 60 : 120,
    origin: { x: side === "left" ? -0.02 : 1.02, y: 0.72 },
  });
  const firstWave = { particleCount: 50, spread: 55, startVelocity: 58 };
  const secondWave = { particleCount: 25, spread: 70, startVelocity: 45 };
  return [
    { delay: 0, options: cannon("left", firstWave) },
    { delay: 0, options: cannon("right", firstWave) },
    { delay: 260, options: cannon("left", secondWave) },
    { delay: 260, options: cannon("right", secondWave) },
  ];
}

function createOverlayCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.testid = "celebration-canvas";
  // 叠在弹窗、抽屉之上，且不挡点击。
  Object.assign(canvas.style, {
    height: "100%",
    inset: "0",
    pointerEvents: "none",
    position: "fixed",
    width: "100%",
    zIndex: String(theme.zIndex.tooltip + 1),
  });
  document.body.appendChild(canvas);
  return canvas;
}

/**
 * 放一次庆祝礼花，返回取消函数（画面卸载时调用）。
 * 礼花库只在这里按需加载，不进入其他画面的包；系统开启「减弱动态效果」时什么都不放。
 */
export function launchCelebration({
  pattern,
  themeKey,
  origin,
  delay = 0,
}: LaunchCelebrationOptions): () => void {
  if (prefersReducedMotion()) return () => {};

  let cancelled = false;
  let canvas: HTMLCanvasElement | null = null;
  let reset: (() => void) | null = null;
  const timers: number[] = [];
  const cleanup = () => {
    timers.forEach((timer) => window.clearTimeout(timer));
    reset?.();
    canvas?.remove();
    canvas = null;
  };
  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      timers.push(window.setTimeout(resolve, ms));
    });

  void Promise.all([import("canvas-confetti"), wait(delay)])
    .then(async ([{ default: confetti }]) => {
      if (cancelled) return;
      canvas = createOverlayCanvas();
      const fire = confetti.create(canvas, {
        disableForReducedMotion: true,
        resize: true,
      });
      reset = fire.reset;
      const shots = getCelebrationShots(
        pattern,
        getCelebrationColors(themeKey),
        origin,
      );
      await Promise.all(
        shots.map(async (shot) => {
          await wait(shot.delay);
          if (!cancelled) await fire(shot.options);
        }),
      );
    })
    // 礼花只是点缀，加载或绘制失败时静默放弃，不影响画面本身。
    .catch(() => {})
    .finally(() => {
      if (!cancelled) cleanup();
    });

  return () => {
    cancelled = true;
    cleanup();
  };
}
