import { afterEach, describe, expect, it, vi } from "vitest";

import {
  closeEmbeddedPageMessageType,
  embeddedPageAttribute,
  embeddedPageInitScript,
  isEmbeddedPage,
  isEmbeddedPageCloseMessage,
  requestEmbeddedPageClose,
} from "./embeddedPage";

afterEach(() => {
  document.documentElement.removeAttribute(embeddedPageAttribute);
  vi.restoreAllMocks();
});

describe("embeddedPage", () => {
  it("顶层窗口执行初始化脚本不打标记", () => {
    new Function(embeddedPageInitScript)();
    expect(isEmbeddedPage()).toBe(false);
  });

  it("<html> 带标记时视为叠层里的页面", () => {
    document.documentElement.setAttribute(embeddedPageAttribute, "");
    expect(isEmbeddedPage()).toBe(true);
  });

  it("关闭请求发给同源外层窗口", () => {
    const post = vi.spyOn(window.parent, "postMessage");
    requestEmbeddedPageClose();
    expect(post).toHaveBeenCalledWith(
      { type: closeEmbeddedPageMessageType },
      window.location.origin,
    );
  });

  it("只接受同源且类型正确的关闭消息", () => {
    const origin = window.location.origin;
    const data = { type: closeEmbeddedPageMessageType };
    expect(
      isEmbeddedPageCloseMessage(new MessageEvent("message", { data, origin })),
    ).toBe(true);
    expect(
      isEmbeddedPageCloseMessage(
        new MessageEvent("message", { data, origin: "https://evil.example" }),
      ),
    ).toBe(false);
    expect(
      isEmbeddedPageCloseMessage(
        new MessageEvent("message", { data: { type: "other" }, origin }),
      ),
    ).toBe(false);
    expect(
      isEmbeddedPageCloseMessage(
        new MessageEvent("message", { data: null, origin }),
      ),
    ).toBe(false);
  });
});
