import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { EntityAvatarImageActions } from "types/actions";

import { useEntityAvatarImage } from "./useEntityAvatarImage";

const mocks = vi.hoisted(() => ({ compressAvatarImage: vi.fn() }));
vi.mock("utils/avatarImage", () => ({
  compressAvatarImage: mocks.compressAvatarImage,
}));

const compressed = new Blob(["small"], { type: "image/webp" });

function setup(actions: Partial<EntityAvatarImageActions> = {}) {
  const onDone = vi.fn();
  const upload = vi.fn(async () => ({ iconUrl: "https://example.com/a.webp" }));
  const download = vi.fn(async () => ({
    imageDataUrl: "data:image/png;base64,AQ==",
  }));
  const hook = renderHook(() =>
    useEntityAvatarImage({ actions: { download, upload, ...actions }, onDone }),
  );
  return { ...hook, download, onDone, upload };
}

beforeEach(() => {
  mocks.compressAvatarImage.mockResolvedValue(compressed);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useEntityAvatarImage", () => {
  it("选择的图片压缩到 256px 后上传，成功后交出地址", async () => {
    const { onDone, result, upload } = setup();
    const file = new Blob(["big"], { type: "image/png" });

    await act(() => result.current.submitFile(file));

    expect(mocks.compressAvatarImage).toHaveBeenCalledWith(file, 256);
    const formData = (upload.mock.calls[0] as unknown[])[1] as FormData;
    expect(formData.get("image")).toBeInstanceOf(Blob);
    expect(onDone).toHaveBeenCalledWith("https://example.com/a.webp");
    expect(result.current.pending).toBeNull();
  });

  it("图片读不出来时显示错误，不上传", async () => {
    mocks.compressAvatarImage.mockRejectedValue(new Error("decode"));
    const { onDone, result, upload } = setup();

    await act(() => result.current.submitFile(new Blob(["x"])));

    expect(upload).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
    expect(result.current.error).toBe("图片读取失败，请换一张图片。");
  });

  it("图片网址先由服务端下载，再压缩上传", async () => {
    const { download, onDone, result } = setup();

    await act(() => result.current.submitImageUrl("https://example.com/a.png"));

    const formData = (download.mock.calls[0] as unknown[])[1] as FormData;
    expect(formData.get("imageUrl")).toBe("https://example.com/a.png");
    expect(mocks.compressAvatarImage).toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledWith("https://example.com/a.webp");
  });

  it("服务端下载失败时显示原因", async () => {
    const { onDone, result } = setup({
      download: vi.fn(async () => ({ error: "没有取到这张图片" })),
    });

    await act(() => result.current.submitImageUrl("https://example.com/a"));

    expect(onDone).not.toHaveBeenCalled();
    expect(result.current.error).toBe("没有取到这张图片");
  });

  it("剪贴板没有图片或读不了时提示", async () => {
    vi.stubGlobal("navigator", {
      clipboard: {
        read: vi.fn(async () => [{ getType: vi.fn(), types: ["text/plain"] }]),
      },
    });
    const { result } = setup();

    await act(() => result.current.paste());
    expect(result.current.error).toBe("剪贴板里没有图片。");

    vi.stubGlobal("navigator", {
      clipboard: {
        read: vi.fn(async () => Promise.reject(new Error("denied"))),
      },
    });
    await act(() => result.current.paste());
    expect(result.current.error).toBe("无法读取剪贴板，请改用从相册选择。");
  });

  it("剪贴板里的图片直接上传", async () => {
    const image = new Blob(["img"], { type: "image/png" });
    vi.stubGlobal("navigator", {
      clipboard: {
        read: vi.fn(async () => [
          { getType: vi.fn(async () => image), types: ["image/png"] },
        ]),
      },
    });
    const { onDone, result } = setup();

    await act(() => result.current.paste());

    await waitFor(() =>
      expect(onDone).toHaveBeenCalledWith("https://example.com/a.webp"),
    );
    expect(mocks.compressAvatarImage).toHaveBeenCalledWith(image, 256);
  });
});
