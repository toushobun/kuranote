import { createEvent, fireEvent } from "@testing-library/react";

export function simulateSheetTouch(
  target: Element,
  type: "touchStart" | "touchMove" | "touchEnd",
  y: number,
  time: number,
  x = 20,
) {
  const touch = { clientX: x, clientY: y, identifier: 1 };
  const event = createEvent[type](target, {
    touches: type === "touchEnd" ? [] : [touch],
    changedTouches: [touch],
  });
  Object.defineProperty(event, "timeStamp", { value: time });
  return fireEvent(target, event);
}

export function mockSheetHeight(target: Element, height = 400) {
  const paper = target.closest<HTMLElement>(".MuiDrawer-paper")!;
  Object.defineProperty(paper, "getBoundingClientRect", {
    configurable: true,
    value: () => new DOMRect(0, 0, 320, height),
  });
  return paper;
}
