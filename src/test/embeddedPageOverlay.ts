import { act, screen } from "@testing-library/react";
import { expect } from "vitest";

import { closeEmbeddedPageMessageType } from "utils/embeddedPage";

/** 模拟叠层 iframe 里的页面请求关闭（管理页点返回「我的」）。 */
export function postEmbeddedPageClose(frame: HTMLIFrameElement) {
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: closeEmbeddedPageMessageType },
        origin: window.location.origin,
        source: frame.contentWindow,
      }),
    );
  });
}

/** 叠层以 iframe 打开指定页面，返回 iframe 供后续操作。 */
export function expectEmbeddedPageFrame(title: string, href: string) {
  const frame = screen.getByTitle(title);
  expect(frame.tagName).toBe("IFRAME");
  expect(frame).toHaveAttribute("src", href);
  return frame as HTMLIFrameElement;
}
