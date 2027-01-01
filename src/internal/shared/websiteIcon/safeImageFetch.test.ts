// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { createSafeImageFetcher } from "./safeImageFetch";

const publicLookup = vi.fn(async () => [
  { address: "93.184.216.34", family: 4 },
]);

function options(overrides = {}) {
  return {
    contentTypes: new Set(["image/png"]),
    maxBytes: 4,
    maxRedirects: 1,
    networkError: () => new Error("network"),
    requireAllowedUrl: () => {},
    signal: AbortSignal.timeout(1000),
    ...overrides,
  };
}

describe("createSafeImageFetcher", () => {
  it.each([
    ["localhost", "http://localhost/a.png"],
    ["内网 IP", "http://10.0.0.1/a.png"],
    ["IPv6 回环", "http://[::1]/a.png"],
  ])("%s 一律拒绝", async (_label, url) => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const fetcher = createSafeImageFetcher({ fetchImpl, lookup: publicLookup });

    await expect(fetcher.fetchImage(new URL(url), options())).rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("主机解析到内网地址时拒绝", async () => {
    const fetcher = createSafeImageFetcher({
      fetchImpl: vi.fn() as unknown as typeof fetch,
      lookup: async () => [{ address: "192.168.1.2", family: 4 }],
    });

    await expect(
      fetcher.fetchImage(new URL("https://intranet.example/a.png"), options()),
    ).rejects.toThrow();
  });

  it("超过大小、类型不对、重定向过多时返回 null", async () => {
    const respond = (response: () => Response) =>
      createSafeImageFetcher({
        fetchImpl: vi.fn(async () => response()) as unknown as typeof fetch,
        lookup: publicLookup,
      }).fetchImage(new URL("https://example.com/a.png"), options());

    await expect(
      respond(
        () =>
          new Response(new Uint8Array([1, 2, 3, 4, 5]), {
            headers: { "content-type": "image/png" },
          }),
      ),
    ).resolves.toBeNull();
    await expect(
      respond(
        () =>
          new Response(new Uint8Array([1]), {
            headers: { "content-type": "image/svg+xml" },
          }),
      ),
    ).resolves.toBeNull();
    await expect(
      respond(
        () =>
          new Response(null, {
            headers: { location: "https://example.com/a.png" },
            status: 302,
          }),
      ),
    ).resolves.toBeNull();
  });

  it("每一跳都先经过调用方的地址检查", async () => {
    const requireAllowedUrl = vi.fn((url: URL) => {
      if (url.hostname !== "example.com") throw new Error("not allowed");
    });
    const fetcher = createSafeImageFetcher({
      fetchImpl: vi.fn(
        async () =>
          new Response(null, {
            headers: { location: "https://other.example/a.png" },
            status: 302,
          }),
      ) as unknown as typeof fetch,
      lookup: publicLookup,
    });

    await expect(
      fetcher.fetchImage(
        new URL("https://example.com/a.png"),
        options({ requireAllowedUrl }),
      ),
    ).rejects.toThrow("not allowed");
    expect(requireAllowedUrl).toHaveBeenCalledTimes(2);
  });

  it("网络失败时抛调用方指定的错误", async () => {
    const fetcher = createSafeImageFetcher({
      fetchImpl: vi.fn(async () => {
        throw new TypeError("fetch failed");
      }) as unknown as typeof fetch,
      lookup: publicLookup,
    });

    await expect(
      fetcher.fetchImage(new URL("https://example.com/a.png"), options()),
    ).rejects.toThrow("network");
  });
});
