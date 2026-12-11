import { vi } from "vitest";

export function mockVisualViewport(layoutHeight = 800, initialScrollY = 0) {
  const viewport = Object.assign(new EventTarget(), {
    height: layoutHeight,
    offsetTop: 0,
  });
  let scrollY = initialScrollY;
  const scrollTo = vi.fn((_left: number, top: number) => {
    scrollY = top;
    vi.stubGlobal("scrollY", scrollY);
  });
  const setWindowScrollY = (nextScrollY: number) => {
    scrollY = nextScrollY;
    vi.stubGlobal("scrollY", scrollY);
    window.dispatchEvent(new Event("scroll"));
  };
  vi.stubGlobal("innerHeight", layoutHeight);
  vi.stubGlobal("scrollY", initialScrollY);
  vi.stubGlobal("scrollTo", scrollTo);
  vi.stubGlobal("visualViewport", viewport);
  return Object.assign(viewport, { scrollTo, setWindowScrollY });
}
