import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type {
  WebsiteIconActionState,
  WebsiteIconStateAction,
} from "types/actions";

import { useWebsiteIconFetch } from "./useWebsiteIconFetch";

function setup(
  fetchIconAction: (
    previous: WebsiteIconActionState,
    formData: FormData,
  ) => Promise<WebsiteIconActionState>,
  iconUrl = "",
) {
  const onIconUrlChange = vi.fn();
  const onWebsiteUrlChange = vi.fn();
  const hook = renderHook(() =>
    useWebsiteIconFetch({
      fetchIconAction,
      iconUrl,
      onIconUrlChange,
      onWebsiteUrlChange,
      websiteUrl: "https://example.com",
    }),
  );
  return { ...hook, onIconUrlChange, onWebsiteUrlChange };
}

describe("useWebsiteIconFetch", () => {
  it("已有图标时初始为成功状态", () => {
    const { result } = setup(vi.fn(), "https://example.com/icon.png");

    expect(result.current.status).toBe("success");
  });

  it("预设图标或自己的图片不显示获取状态，改网址时保留", () => {
    const { onIconUrlChange, result } = setup(vi.fn(), "kura:bank");

    expect(result.current.status).toBe("idle");
    act(() => result.current.clearWebsiteIcon());
    expect(onIconUrlChange).not.toHaveBeenCalled();
  });

  it("改网址时网站图标跟着清除", () => {
    const { onIconUrlChange, result } = setup(
      vi.fn(),
      "https://example.com/icon.png",
    );

    act(() => result.current.clearWebsiteIcon());
    expect(onIconUrlChange).toHaveBeenCalledWith("");
    expect(result.current.status).toBe("idle");
  });

  it("换成抽屉里选的头像时回到无状态", () => {
    const { onIconUrlChange, result } = setup(
      vi.fn(),
      "https://example.com/icon.png",
    );

    act(() => result.current.replace("kura:coffee"));
    expect(onIconUrlChange).toHaveBeenCalledWith("kura:coffee");
    expect(result.current.status).toBe("idle");
  });

  it("获取成功后通知图标地址并带上网址", async () => {
    const fetchIconAction = vi.fn<WebsiteIconStateAction>(async () => ({
      iconUrl: "/icon.png",
    }));
    const { result, onIconUrlChange } = setup(fetchIconAction);

    await act(() => result.current.fetchIcon());

    expect(fetchIconAction.mock.calls[0]?.[1].get("websiteUrl")).toBe(
      "https://example.com",
    );
    expect(onIconUrlChange).toHaveBeenCalledWith("/icon.png");
    expect(result.current.status).toBe("success");
  });

  it("取到图标时把网址换成服务端补全后的写法", async () => {
    const { result, onWebsiteUrlChange } = setup(
      vi.fn(async () => ({
        iconUrl: "/icon.png",
        websiteUrl: "https://www.example.com",
      })),
    );

    await act(() => result.current.fetchIcon());

    expect(onWebsiteUrlChange).toHaveBeenCalledWith("https://www.example.com");
  });

  it("网址写法没变或获取失败时不改网址", async () => {
    const same = setup(
      vi.fn(async () => ({
        iconUrl: "/icon.png",
        websiteUrl: "https://example.com",
      })),
    );
    await act(() => same.result.current.fetchIcon());
    expect(same.onWebsiteUrlChange).not.toHaveBeenCalled();

    const failed = setup(
      vi.fn(async () => ({ error: "失败", websiteUrl: "https://www.x.com" })),
    );
    await act(() => failed.result.current.fetchIcon());
    expect(failed.onWebsiteUrlChange).not.toHaveBeenCalled();
  });

  it("获取失败时清空图标并保留服务端文案", async () => {
    const { result, onIconUrlChange } = setup(
      vi.fn(async () => ({ error: "网址无法访问" })),
    );

    await act(() => result.current.fetchIcon());

    expect(onIconUrlChange).toHaveBeenCalledWith("");
    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("网址无法访问");
  });

  it("获取中清除后忽略迟到的结果", async () => {
    let resolve: (state: WebsiteIconActionState) => void = () => {};
    const { result, onIconUrlChange } = setup(
      () => new Promise((done) => (resolve = done)),
    );

    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = result.current.fetchIcon();
    });
    expect(result.current.status).toBe("loading");
    act(() => result.current.clear());
    await act(async () => {
      resolve({ iconUrl: "/late.png" });
      await pending;
    });

    expect(onIconUrlChange).not.toHaveBeenCalledWith("/late.png");
    expect(result.current.status).toBe("idle");
  });
});
