// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { entityAvatarErrorCodes } from "./errors";
import {
  createEntityAvatarService,
  resolveEntityAvatarIconUrl,
} from "./entityAvatarService";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const objectId = "0f8fad5b-d9cb-469f-a165-70867728950e";
const supabaseUrl = "https://project.supabase.co";
const publicLookup = vi.fn(async () => [
  { address: "93.184.216.34", family: 4 },
]);
const webpBytes = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2,
]);

function createService(
  dependencies: Parameters<typeof createEntityAvatarService>[0] = {},
) {
  const storage = { upload: vi.fn(async () => {}) };
  return {
    service: createEntityAvatarService({
      lookup: publicLookup,
      randomId: () => objectId,
      storage,
      ...dependencies,
    }),
    storage,
  };
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", supabaseUrl);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("resolveEntityAvatarIconUrl", () => {
  const ownImage = `${supabaseUrl}/storage/v1/object/public/entity-avatars/${ledgerId}/${objectId}.webp`;
  const websiteIcon = `${supabaseUrl}/storage/v1/object/public/website-icons/example.com`;

  it("只认预设图标、本账本的图片、本网址的网站图标", () => {
    const resolve = (previewIconUrl: string, websiteUrl = "") =>
      resolveEntityAvatarIconUrl({ ledgerId, previewIconUrl, websiteUrl });

    expect(resolve("kura:bank")).toBe("kura:bank");
    expect(resolve(ownImage)).toBe(ownImage);
    expect(resolve(websiteIcon, "https://example.com")).toBe(websiteIcon);
    expect(resolve(websiteIcon, "https://example.net")).toBeNull();
    expect(resolve("kura:unknown")).toBeNull();
    expect(resolve("https://example.com/photo.png")).toBeNull();
    expect(
      resolveEntityAvatarIconUrl({
        ledgerId: "other-ledger",
        previewIconUrl: ownImage,
        websiteUrl: null,
      }),
    ).toBeNull();
  });
});

describe("uploadImage", () => {
  it("存到账本目录下的随机文件名，返回公开地址", async () => {
    const { service, storage } = createService();

    await expect(
      service.uploadImage({
        bytes: webpBytes,
        contentType: "image/webp",
        ledgerId,
      }),
    ).resolves.toBe(
      `${supabaseUrl}/storage/v1/object/public/entity-avatars/${ledgerId}/${objectId}.webp`,
    );
    expect(storage.upload).toHaveBeenCalledWith(
      `${ledgerId}/${objectId}.webp`,
      {
        bytes: webpBytes,
        contentType: "image/webp",
      },
    );
  });

  it.each([
    ["不支持的格式", new Uint8Array([1, 2, 3]), "image/png"],
    ["内容和格式不符", new Uint8Array([1, 2, 3]), "image/webp"],
    ["空文件", new Uint8Array(), "image/jpeg"],
    ["超过大小上限", new Uint8Array(256 * 1024 + 1).fill(0xff), "image/jpeg"],
  ])("%s时不保存", async (_label, bytes, contentType) => {
    const { service, storage } = createService();

    await expect(
      service.uploadImage({ bytes, contentType, ledgerId }),
    ).rejects.toMatchObject({ code: entityAvatarErrorCodes.imageInvalid });
    expect(storage.upload).not.toHaveBeenCalled();
  });
});

describe("downloadImage", () => {
  it("下载公网图片并跟随重定向", async () => {
    const fetchImpl = vi.fn(async (request: RequestInfo | URL) =>
      String(request).endsWith("/old.png")
        ? new Response(null, {
            headers: { location: "https://cdn.example.com/new.png" },
            status: 302,
          })
        : new Response(new Uint8Array([7, 8]), {
            headers: { "content-type": "image/png" },
          }),
    ) as unknown as typeof fetch;
    const { service } = createService({ fetchImpl });

    await expect(
      service.downloadImage("https://example.com/old.png"),
    ).resolves.toEqual({
      bytes: new Uint8Array([7, 8]),
      contentType: "image/png",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("不是图片时报没有取到", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response("<html></html>", {
          headers: { "content-type": "text/html" },
        }),
    ) as unknown as typeof fetch;
    const { service } = createService({ fetchImpl });

    await expect(
      service.downloadImage("https://example.com/page"),
    ).rejects.toMatchObject({ code: entityAvatarErrorCodes.imageFetchFailed });
  });

  it.each([
    "ftp://example.com/a.png",
    "not a url",
    "https://user:pw@example.com/a.png",
  ])("网址不合规（%s）时不访问网络", async (imageUrl) => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const { service } = createService({ fetchImpl });

    await expect(service.downloadImage(imageUrl)).rejects.toMatchObject({
      code: entityAvatarErrorCodes.imageUrlInvalid,
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("重定向到内网地址时拒绝", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(null, {
          headers: { location: "http://127.0.0.1/admin.png" },
          status: 302,
        }),
    ) as unknown as typeof fetch;
    const { service } = createService({ fetchImpl });

    await expect(
      service.downloadImage("https://example.com/a.png"),
    ).rejects.toMatchObject({ code: "website_url_invalid" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
