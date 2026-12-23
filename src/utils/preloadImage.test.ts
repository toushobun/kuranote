import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { preloadImage } from "./preloadImage";

describe("preloadImage", () => {
  const createdSources: string[] = [];
  let decode: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    decode = vi.fn(() => Promise.resolve());
    vi.stubGlobal(
      "Image",
      class {
        decoding = "";
        decode = decode;
        set src(value: string) {
          createdSources.push(value);
        }
      },
    );
  });

  afterEach(() => {
    createdSources.length = 0;
    vi.unstubAllGlobals();
  });

  it("下载并解码图片", () => {
    preloadImage("/first.webp");

    expect(createdSources).toEqual(["/first.webp"]);
    expect(decode).toHaveBeenCalledTimes(1);
  });

  it("同一地址只预加载一次", () => {
    preloadImage("/second.webp");
    preloadImage("/second.webp");
    preloadImage("/third.webp");

    expect(createdSources).toEqual(["/second.webp", "/third.webp"]);
  });

  it("解码失败后允许再次预加载", async () => {
    decode.mockReturnValueOnce(Promise.reject(new Error("offline")));

    preloadImage("/retry.webp");
    await Promise.resolve();
    await Promise.resolve();
    preloadImage("/retry.webp");

    expect(createdSources).toEqual(["/retry.webp", "/retry.webp"]);
  });
});
