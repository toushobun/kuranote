// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import {
  downloadEntityAvatarImage,
  uploadEntityAvatarImage,
} from "./entityAvatarActions";
import { entityAvatarErrorMessages } from "internal/shared/entityAvatar/errors";
import { ValidationError } from "internal/shared/errors/appError";

function formWith(entries: Record<string, string | Blob>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) formData.set(key, value);
  return formData;
}

describe("uploadEntityAvatarImage", () => {
  it("把上传的图片内容与类型交给 upload，返回地址", async () => {
    const upload = vi.fn(async () => "https://example.com/a.webp");
    const image = new Blob([new Uint8Array([1, 2])], { type: "image/webp" });

    await expect(
      uploadEntityAvatarImage(formWith({ image }), "account", upload),
    ).resolves.toEqual({ iconUrl: "https://example.com/a.webp" });
    expect(upload).toHaveBeenCalledWith({
      bytes: new Uint8Array([1, 2]),
      contentType: "image/webp",
    });
  });

  it("没有图片或保存失败时返回错误", async () => {
    const upload = vi.fn(async () => {
      throw new ValidationError("code", "图片读取失败，请换一张图片。");
    });

    await expect(
      uploadEntityAvatarImage(formWith({}), "account", upload),
    ).resolves.toMatchObject({ error: entityAvatarErrorMessages.imageInvalid });
    await expect(
      uploadEntityAvatarImage(
        formWith({ image: new Blob(["x"], { type: "image/webp" }) }),
        "account",
        upload,
      ),
    ).resolves.toMatchObject({ error: "图片读取失败，请换一张图片。" });
  });

  it("意外错误只显示通用失败文案", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      uploadEntityAvatarImage(
        formWith({ image: new Blob(["x"], { type: "image/webp" }) }),
        "merchant",
        async () => {
          throw new Error("boom");
        },
      ),
    ).resolves.toMatchObject({
      error: entityAvatarErrorMessages.storageFailed,
    });
  });
});

describe("downloadEntityAvatarImage", () => {
  it("下载结果以 data URL 返回", async () => {
    const download = vi.fn(async () => ({
      bytes: new Uint8Array([1, 2, 3]),
      contentType: "image/png",
    }));

    await expect(
      downloadEntityAvatarImage(
        formWith({ imageUrl: " https://example.com/a.png " }),
        "account",
        download,
      ),
    ).resolves.toEqual({ imageDataUrl: "data:image/png;base64,AQID" });
    expect(download).toHaveBeenCalledWith("https://example.com/a.png");
  });

  it("没填网址时不下载", async () => {
    const download = vi.fn();

    await expect(
      downloadEntityAvatarImage(formWith({}), "account", download),
    ).resolves.toMatchObject({
      error: entityAvatarErrorMessages.imageUrlInvalid,
    });
    expect(download).not.toHaveBeenCalled();
  });
});
