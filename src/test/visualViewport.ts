import { vi } from "vitest";

export function mockVisualViewport(layoutHeight = 800, initialScrollY = 0) {
  const viewport = Object.assign(new EventTarget(), {
    height: layoutHeight,
    offsetTop: 0,
  });
  const setWindowScrollY = (nextScrollY: number, notify = true) => {
    vi.stubGlobal("scrollY", nextScrollY);
    if (notify) window.dispatchEvent(new Event("scroll"));
  };
  const scrollTo = vi.fn((options: number | ScrollToOptions, top = 0) => {
    setWindowScrollY(
      typeof options === "number" ? top : (options.top ?? window.scrollY),
      false,
    );
  });
  vi.stubGlobal("innerHeight", layoutHeight);
  vi.stubGlobal("scrollY", initialScrollY);
  vi.stubGlobal("scrollTo", scrollTo);
  vi.stubGlobal("visualViewport", viewport);
  return Object.assign(viewport, { scrollTo, setWindowScrollY });
}
