import { fireEvent } from "@testing-library/react";

/** 列表行左滑（#1387）测试用的触摸指针。 */
export const swipePointer = {
  button: 0,
  isPrimary: true,
  pointerId: 1,
  pointerType: "touch",
};

/** 在行上从 from 横向拖到 to 再松手（y 不变）。 */
export function swipeRow(element: HTMLElement, from: number, to: number) {
  const y = 100;
  fireEvent.pointerDown(element, {
    ...swipePointer,
    clientX: from,
    clientY: y,
  });
  fireEvent.pointerMove(element, {
    ...swipePointer,
    clientX: (from + to) / 2,
    clientY: y,
  });
  fireEvent.pointerMove(element, { ...swipePointer, clientX: to, clientY: y });
  fireEvent.pointerUp(element, { ...swipePointer, clientX: to, clientY: y });
}
