import { vi } from "vitest";

/**
 * jsdom 没有 canvas 绘图能力，测试中把礼花库换成只记录调用的替身（在 test/setup.ts 统一替换）。
 * create 总是返回同一个 fire，便于断言放了几次、用了什么参数。
 */
const fire = Object.assign(
  vi.fn(() => Promise.resolve()),
  { reset: vi.fn() },
);

export const canvasConfettiMock = {
  create: vi.fn(() => fire),
  fire,
};

export const canvasConfettiModule = {
  default: Object.assign(vi.fn(), { create: canvasConfettiMock.create }),
};
