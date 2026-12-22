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
  document.documentElement.style.removeProperty("--app-safe-area-inset-top");
  vi.restoreAllMocks();
});

describe("embeddedPage", () => {
  it("顶层窗口执行初始化脚本不打标记", () => {
    new Function(embeddedPageInitScript)();
    expect(isEmbeddedPage()).toBe(false);
  });

  it("在 iframe 里执行初始化脚本打标记，并把顶部安全区归零", () => {
    const frameWindow = { self: {}, top: {} };
    new Function("window", "document", embeddedPageInitScript)(
      frameWindow,
      document,
    );
    expect(isEmbeddedPage()).toBe(true);
    expect(
      document.documentElement.style.getPropertyValue(
        "--app-safe-area-inset-top",
      ),
    ).toBe("0px");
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
