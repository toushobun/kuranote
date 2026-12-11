import { vi } from "vitest";

export function mockVisualViewport(layoutHeight = 800) {
  const viewport = Object.assign(new EventTarget(), {
    height: layoutHeight,
    offsetTop: 0,
  });
  vi.stubGlobal("innerHeight", layoutHeight);
  vi.stubGlobal("visualViewport", viewport);
  return viewport;
}
