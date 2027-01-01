// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { websiteIconErrorMessages } from "./errors";
import {
  createWebsiteIconService,
  getReusableWebsiteIconUrl,
} from "./websiteIconService";
import type { WebsiteIconStorage } from "./websiteIconStorage";
import {
  RepositoryError,
  ValidationError,
} from "internal/shared/errors/appError";

const publicLookup = vi.fn(async () => [
  { address: "142.250.196.36", family: 4 },
]);
const supabaseUrl = "https://project.supabase.co";
const storedIconUrl = (objectKey: string) =>
  `${supabaseUrl}/storage/v1/object/public/website-icons/${objectKey}`;

function createMemoryStorage(initialKeys: string[] = []) {
  const objects = new Map<string, { bytes: Uint8Array; contentType: string }>(
    initialKeys.map((key) => [
      key,
      { bytes: new Uint8Array([9]), contentType: "image/png" },
    ]),
  );
  const storage = {
    exists: vi.fn(async (key: string) => objects.has(key)),
    listObjectKeys: vi.fn(async () => new Set(objects.keys())),
    upload: vi.fn(
      async (key: string, icon: { bytes: Uint8Array; contentType: string }) => {
        objects.set(key, icon);
      },
    ),
  } satisfies WebsiteIconStorage;
  return { objects, storage };
}

function pngResponse(bytes = [1, 2, 3]) {
  return new Response(new Uint8Array(bytes), {
    headers: { "content-type": "image/png" },
  });
}

function createService(
  dependencies: Parameters<typeof createWebsiteIconService>[0] = {},
) {
  return createWebsiteIconService({
    lookup: publicLookup,
    storage: createMemoryStorage().storage,
    ...dependencies,
  });
}

describe("createWebsiteIconService", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", supabaseUrl);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("只复用与当前网址对应的本项目 Storage 头像地址", () => {
    const iconUrl = storedIconUrl("example.com");

    expect(
      getReusableWebsiteIconUrl("https://example.com/products", iconUrl),
    ).toBe(iconUrl);
    expect(getReusableWebsiteIconUrl("https://other.example", iconUrl)).toBe(
      null,
    );
    expect(
      getReusableWebsiteIconUrl(
        "https://example.com",
        "https://evil.example/storage/v1/object/public/website-icons/example.com",
      ),
    ).toBeNull();
    expect(
      getReusableWebsiteIconUrl(
        "https://example.com",
        "https://www.google.com/s2/favicons?domain_url=https%3A%2F%2Fexample.com&sz=128",
      ),
    ).toBeNull();
  });

  it("已存进 Storage 的官网直接返回地址，不再请求 Google", async () => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const { storage } = createMemoryStorage(["example.com"]);
    const service = createService({ fetchImpl, storage });

    await expect(
      service.fetchIcon("https://example.com/path"),
    ).resolves.toEqual({
      url: storedIconUrl("example.com"),
      websiteUrl: "https://example.com/path",
    });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it("未存过时只向固定 favicon 提供方请求一次并存进 Storage，优先补成 www", async () => {
    const fetchImpl = vi.fn(async () =>
      pngResponse(),
    ) as unknown as typeof fetch;
    const { objects, storage } = createMemoryStorage();
    const service = createService({ fetchImpl, storage });

    await expect(
      service.fetchIcon("https://Example.com:8443/path"),
    ).resolves.toEqual({
      url: storedIconUrl("www.example.com_8443"),
      websiteUrl: "https://www.Example.com:8443/path",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(String(vi.mocked(fetchImpl).mock.calls[0]?.[0])).toBe(
      "https://www.google.com/s2/favicons?domain_url=https%3A%2F%2Fwww.example.com%3A8443&sz=128",
    );
    expect(objects.get("www.example.com_8443")).toEqual({
      bytes: new Uint8Array([1, 2, 3]),
      contentType: "image/png",
    });
  });

  it.each([
    {
      name: "补了 www 取不到（如子域名）时保存原写法",
      input: "https://pay.example.com/a",
      iconHost: "pay.example.com",
      expected: "https://pay.example.com/a",
    },
    {
      name: "带 www 取不到时改用不带 www 的写法",
      input: "https://www.example.com",
      iconHost: "example.com",
      expected: "https://example.com",
    },
  ])("$name", async ({ input, iconHost, expected }) => {
    const fetchImpl = vi.fn(async (request: RequestInfo | URL) =>
      new URL(String(request)).searchParams.get("domain_url") ===
      `https://${iconHost}`
        ? pngResponse()
        : new Response(null, { status: 404 }),
    ) as unknown as typeof fetch;
    const { objects, storage } = createMemoryStorage();
    const service = createService({ fetchImpl, storage });

    await expect(service.fetchIcon(input)).resolves.toEqual({
      url: storedIconUrl(iconHost),
      websiteUrl: expected,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect([...objects.keys()]).toEqual([iconHost]);
  });

  it("没写 https:// 时补上", async () => {
    const service = createService({
      fetchImpl: vi.fn(async () => pngResponse()) as unknown as typeof fetch,
    });

    await expect(service.fetchIcon("boc.cn")).resolves.toEqual({
      url: storedIconUrl("www.boc.cn"),
      websiteUrl: "https://www.boc.cn",
    });
  });

  it("补 www 的那次查不到域名时不报错，继续用原写法", async () => {
    const lookup = vi.fn(async (hostname: string) => {
      if (hostname === "www.pay.example.com") throw new Error("ENOTFOUND");
      return [{ address: "142.250.196.36", family: 4 }];
    });
    const fetchImpl = vi.fn(async () =>
      pngResponse(),
    ) as unknown as typeof fetch;
    const service = createService({ fetchImpl, lookup });

    await expect(
      service.fetchIcon("https://pay.example.com"),
    ).resolves.toMatchObject({ websiteUrl: "https://pay.example.com" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("加不加 www 都取不到时返回获取失败", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(null, { status: 404 }),
    ) as unknown as typeof fetch;
    const { storage } = createMemoryStorage();
    const service = createService({ fetchImpl, storage });

    await expect(
      service.fetchIcon("https://example.com"),
    ).rejects.toMatchObject({ code: "website_icon_fetch_failed" });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it("IP 地址网址不换 www 重试", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(null, { status: 404 }),
    ) as unknown as typeof fetch;
    const service = createService({ fetchImpl });

    await expect(
      service.fetchIcon("https://142.250.196.36"),
    ).rejects.toMatchObject({ code: "website_icon_fetch_failed" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("Supabase 地址不是 https（本地开发）时不抓取并返回安全错误", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const service = createService({ fetchImpl });

    await expect(
      service.fetchIcon("https://example.com"),
    ).rejects.toMatchObject({ code: "website_icon_storage_failed" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("不保存 svg 等 bucket 不允许的图片类型", async () => {
    const { storage } = createMemoryStorage();
    const service = createService({
      fetchImpl: vi.fn(
        async () =>
          new Response("<svg/>", {
            headers: { "content-type": "image/svg+xml" },
          }),
      ) as unknown as typeof fetch,
      storage,
    });

    await expect(
      service.fetchIcon("https://example.com"),
    ).rejects.toMatchObject({ code: "website_icon_fetch_failed" });
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it("批量补齐只抓缺失的官网，同主机去重，单个失败不中断", async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes("broken.example")
        ? new Response(null, { status: 404 })
        : pngResponse(),
    ) as unknown as typeof fetch;
    const { objects, storage } = createMemoryStorage(["stored.example"]);
    const service = createService({ fetchImpl, storage });

    await expect(
      service.storeMissingIcons(
        [
          "https://stored.example/",
          "https://new.example/a",
          "https://new.example/b",
          "https://broken.example/",
        ],
        { concurrency: 2 },
      ),
    ).resolves.toEqual({ existing: 1, failed: 1, skipped: 0, stored: 1 });
    // new.example 1 次；broken.example 与 www.broken.example 各 1 次。
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect([...objects.keys()].sort()).toEqual([
      "new.example",
      "stored.example",
    ]);
  });

  it("批量补齐超过截止时间后剩余官网留到下次", async () => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const service = createService({ fetchImpl });

    await expect(
      service.storeMissingIcons(["https://a.example/", "https://b.example/"], {
        deadline: 0,
      }),
    ).resolves.toEqual({ existing: 0, failed: 0, skipped: 2, stored: 0 });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("允许跳转到 Google favicon 静态资源域并保存最终图片", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          headers: {
            location:
              "https://t2.gstatic.com/faviconV2?url=https://example.com&size=128",
          },
          status: 301,
        }),
      )
      .mockResolvedValueOnce(
        new Response(new Uint8Array([1, 2, 3]), {
          headers: { "content-type": "image/png" },
        }),
      ) as unknown as typeof fetch;
    const service = createService({ fetchImpl });

    await expect(service.fetchIcon("https://www.example.com")).resolves.toEqual(
      {
        url: storedIconUrl("www.example.com"),
        websiteUrl: "https://www.example.com",
      },
    );
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it.each([
    {
      name: "空响应",
      response: new Response(null, {
        headers: { "content-type": "image/png" },
      }),
    },
    {
      name: "响应头声明资源过大",
      response: new Response(new Uint8Array([1]), {
        headers: {
          "content-length": String(256 * 1024 + 1),
          "content-type": "image/png",
        },
      }),
    },
    {
      name: "下载过程中读取失败",
      response: new Response(
        new ReadableStream({
          start(controller) {
            controller.error(new Error("stream failed"));
          },
        }),
        { headers: { "content-type": "image/png" } },
      ),
    },
  ])("拒绝$name", async ({ response }) => {
    const service = createService({
      fetchImpl: vi.fn(async () => response) as unknown as typeof fetch,
    });

    await expect(
      service.fetchIcon("https://example.com"),
    ).rejects.toMatchObject({ code: "website_icon_fetch_failed" });
  });

  it("分块响应超过上限时立即取消剩余下载", async () => {
    let canceled = false;
    let pullCount = 0;
    const chunks = Array.from({ length: 5 }, () => new Uint8Array(128 * 1024));
    const body = new ReadableStream<Uint8Array>({
      cancel() {
        canceled = true;
      },
      pull(controller) {
        const chunk = chunks.shift();
        pullCount += 1;
        if (chunk) controller.enqueue(chunk);
        else controller.close();
      },
    });
    const service = createService({
      fetchImpl: vi.fn(
        async () =>
          new Response(body, {
            headers: { "content-type": "image/png" },
          }),
      ) as unknown as typeof fetch,
    });

    await expect(
      service.fetchIcon("https://example.com"),
    ).rejects.toMatchObject({ code: "website_icon_fetch_failed" });
    expect(canceled).toBe(true);
    expect(pullCount).toBeLessThan(5);
  });

  it.each([
    "http://localhost/logo.png",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/icon",
    "http://[::ffff:7f00:1]/icon",
    "https://user:password@example.com",
  ])("拒绝本机、metadata、内网或含凭据的网址：%s", async (websiteUrl) => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const service = createService({
      fetchImpl,
    });

    await expect(service.fetchIcon(websiteUrl)).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("DNS 解析到私网地址时拒绝请求", async () => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const service = createService({
      fetchImpl,
      lookup: async () => [{ address: "10.0.0.8", family: 4 }],
    });

    await expect(
      service.fetchIcon("https://example.com"),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each(["::ffff:7f00:1", "0:0:0:0:0:ffff:127.0.0.1"])(
    "DNS 解析到 IPv4-mapped IPv6 私网地址时拒绝请求：%s",
    async (address) => {
      const fetchImpl = vi.fn() as unknown as typeof fetch;
      const service = createService({
        fetchImpl,
        lookup: async () => [{ address, family: 6 }],
      });

      await expect(
        service.fetchIcon("https://example.com"),
      ).rejects.toBeInstanceOf(ValidationError);
      expect(fetchImpl).not.toHaveBeenCalled();
    },
  );

  it.each(["::7f00:1", "::a9fe:a9fe"])(
    "DNS 解析到 IPv4-compatible IPv6 私网地址时拒绝请求：%s",
    async (address) => {
      const fetchImpl = vi.fn() as unknown as typeof fetch;
      const service = createService({
        fetchImpl,
        lookup: async () => [{ address, family: 6 }],
      });

      await expect(
        service.fetchIcon("https://example.com"),
      ).rejects.toBeInstanceOf(ValidationError);
      expect(fetchImpl).not.toHaveBeenCalled();
    },
  );

  it("拒绝跳转到非白名单主机且不继续请求", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(null, {
          headers: { location: "https://evil.example/icon.png" },
          status: 302,
        }),
    ) as unknown as typeof fetch;
    const service = createService({
      fetchImpl,
    });

    await expect(
      service.fetchIcon("https://www.example.com"),
    ).rejects.toBeInstanceOf(RepositoryError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("外部图标请求超时时停止等待并返回安全错误", async () => {
    const fetchImpl = vi.fn(
      async (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal;
          signal?.addEventListener("abort", () => reject(signal.reason), {
            once: true,
          });
        }),
    ) as unknown as typeof fetch;
    const service = createService({
      fetchImpl,
      lookup: publicLookup,
      timeoutMs: 5,
    });

    await expect(
      service.fetchIcon("https://example.com"),
    ).rejects.toMatchObject({
      code: "website_icon_fetch_failed",
      message: websiteIconErrorMessages.fetchFailed,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
