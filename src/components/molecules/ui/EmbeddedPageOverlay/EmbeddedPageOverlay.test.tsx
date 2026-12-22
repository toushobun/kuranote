import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { routerMock } from "test/mocks/navigation";
import {
  expectEmbeddedPageFrame,
  postEmbeddedPageClose,
} from "test/embeddedPageOverlay";
import { closeEmbeddedPageMessageType } from "utils/embeddedPage";

import { EmbeddedPageOverlay } from "./EmbeddedPageOverlay";

vi.mock("next/navigation", () => import("test/mocks/navigation"));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function setup() {
  const onClose = vi.fn();
  render(
    <EmbeddedPageOverlay
      href="/merchants"
      title="管理商家"
      loadingLabel="管理页读取中"
      onClose={onClose}
    />,
  );
  return { onClose, frame: expectEmbeddedPageFrame("管理商家", "/merchants") };
}

describe("EmbeddedPageOverlay", () => {
  it("读取完成前显示转圈，读取后显示页面", () => {
    const { frame } = setup();
    expect(screen.getByRole("status", { name: "管理页读取中" })).toBeVisible();
    fireEvent.load(frame);
    expect(screen.queryByRole("status", { name: "管理页读取中" })).toBeNull();
  });

  it("页面请求关闭时关闭叠层并刷新下面页面的数据", () => {
    const { frame, onClose } = setup();
    postEmbeddedPageClose(frame);
    expect(onClose).toHaveBeenCalledOnce();
    expect(routerMock.refresh).toHaveBeenCalledOnce();
  });

  it("不是叠层 iframe 发来的消息不关闭", () => {
    const { onClose } = setup();
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: closeEmbeddedPageMessageType },
          origin: window.location.origin,
          source: window,
        }),
      );
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("按 Esc 关闭叠层", () => {
    const { onClose } = setup();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "管理商家" }), {
      key: "Escape",
    });
    expect(onClose).toHaveBeenCalledOnce();
    expect(routerMock.refresh).toHaveBeenCalledOnce();
  });
});
