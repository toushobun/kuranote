import { afterEach, describe, expect, it, vi } from "vitest";

import { canvasConfettiMock } from "test/mocks/canvasConfetti";
import { mockMatchMedia } from "test/matchMedia";
import { userThemeTokens } from "theme/userThemeTokens";

import {
  getCelebrationColors,
  getCelebrationShots,
  launchCelebration,
} from "./launchCelebration";

const canvasSelector = '[data-testid="celebration-canvas"]';

let restoreMatchMedia: (() => void) | null = null;

afterEach(() => {
  restoreMatchMedia?.();
  restoreMatchMedia = null;
  vi.clearAllMocks();
  document.querySelectorAll(canvasSelector).forEach((node) => node.remove());
});

describe("getCelebrationColors", () => {
  it("取当前主题的强调色三档，加上金币色与爱心粉", () => {
    const { palette, semantic } = userThemeTokens.lavenderDream;

    expect(getCelebrationColors("lavenderDream")).toEqual([
      palette.accent,
      palette.accentLight,
      palette.accentDeep,
      semantic.warning,
      semantic.warningBg,
      semantic.expense,
    ]);
  });
});

describe("getCelebrationShots", () => {
  it("两侧礼花从左右下方各喷两波，粒子总数不超过 150", () => {
    const shots = getCelebrationShots("sideCannons", ["#000"]);

    expect(shots.map(({ options }) => options.angle)).toEqual([
      60, 120, 60, 120,
    ]);
    const total = shots.reduce(
      (sum, { options }) => sum + (options.particleCount ?? 0),
      0,
    );
    expect(total).toBeLessThanOrEqual(150);
  });

  it("一小束礼花从指定位置散开", () => {
    const [shot] = getCelebrationShots("burst", ["#000"], { x: 0.3, y: 0.2 });

    expect(shot.options.origin).toEqual({ x: 0.3, y: 0.2 });
  });
});

describe("launchCelebration", () => {
  it("在最上层的透明画布上放礼花，放完后移除画布", async () => {
    launchCelebration({ pattern: "burst", themeKey: "amberWarmth" });

    await vi.waitFor(() => {
      expect(canvasConfettiMock.fire).toHaveBeenCalledTimes(1);
    });
    expect(canvasConfettiMock.create).toHaveBeenCalledWith(
      expect.any(HTMLCanvasElement),
      expect.objectContaining({ disableForReducedMotion: true }),
    );
    expect(canvasConfettiMock.fire).toHaveBeenCalledWith(
      expect.objectContaining({ colors: getCelebrationColors("amberWarmth") }),
    );
    await vi.waitFor(() => {
      expect(document.querySelector(canvasSelector)).toBeNull();
    });
  });

  it("取消后不再放礼花并移除画布", async () => {
    const cancel = launchCelebration({
      delay: 50,
      pattern: "sideCannons",
      themeKey: "amberWarmth",
    });
    cancel();

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(canvasConfettiMock.create).not.toHaveBeenCalled();
    expect(document.querySelector(canvasSelector)).toBeNull();
  });

  it("系统开启减弱动态效果时什么都不放", async () => {
    restoreMatchMedia = mockMatchMedia(true);

    launchCelebration({ pattern: "sideCannons", themeKey: "amberWarmth" });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(canvasConfettiMock.create).not.toHaveBeenCalled();
  });
});
