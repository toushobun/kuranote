import { describe, expect, it, vi } from "vitest";

import {
  buildPageCacheKey,
  createMemoryPageCacheStorage,
  createPageCacheStore,
  normalizePageCacheSearch,
  pageCacheMaxEntriesPerScope,
  type PageCacheStorage,
} from "./pageCacheStore";

describe("pageCacheStore", () => {
  it("写入后立刻能同步读到，并通知订阅者", async () => {
    const store = createPageCacheStore(() => createMemoryPageCacheStorage());
    const listener = vi.fn();
    store.subscribe(listener);

    await store.write("u:l", "u:l|dashboard|", { total: 1 });

    expect(store.read("u:l|dashboard|")).toEqual({ total: 1 });
    expect(listener).toHaveBeenCalled();
  });

  it("重开 App 时从手机存储读回当前账号 + 账本的条目", async () => {
    const storage = createMemoryPageCacheStorage();
    await storage.put({ data: "mine", key: "a", savedAt: 1, scope: "u:l" });
    await storage.put({ data: "other", key: "b", savedAt: 1, scope: "u:x" });
    const store = createPageCacheStore(() => storage);

    await store.loadScope("u:l");

    expect(store.read("a")).toBe("mine");
    expect(store.read("b")).toBeUndefined();
  });

  it("读回来的旧条目不盖掉页面刚写进去的新数据", async () => {
    const storage = createMemoryPageCacheStorage();
    await storage.put({ data: "old", key: "a", savedAt: 1, scope: "u:l" });
    const store = createPageCacheStore(() => storage);
    await store.write("u:l", "a", "new");

    await store.loadScope("u:l");

    expect(store.read("a")).toBe("new");
  });

  it("同一账号 + 账本超过上限时删掉最久没更新的", async () => {
    const storage = createMemoryPageCacheStorage();
    const store = createPageCacheStore(() => storage);
    const now = vi.spyOn(Date, "now");
    for (let index = 0; index <= pageCacheMaxEntriesPerScope; index += 1) {
      now.mockReturnValue(index);
      await store.write("u:l", `key-${index}`, index);
    }
    now.mockRestore();

    expect(store.read("key-0")).toBeUndefined();
    expect(store.read(`key-${pageCacheMaxEntriesPerScope}`)).toBe(
      pageCacheMaxEntriesPerScope,
    );
    expect(await storage.listScope("u:l")).toHaveLength(
      pageCacheMaxEntriesPerScope,
    );
  });

  it("清空后内存和手机存储都没有了", async () => {
    const storage = createMemoryPageCacheStorage();
    const store = createPageCacheStore(() => storage);
    await store.write("u:l", "a", 1);

    await store.clear();

    expect(store.read("a")).toBeUndefined();
    expect(await storage.listScope("u:l")).toEqual([]);
  });

  it("手机存储出错时当作没有缓存，页面照常", async () => {
    const failing: PageCacheStorage = {
      clear: () => Promise.reject(new Error("quota")),
      listScope: () => Promise.reject(new Error("quota")),
      put: () => Promise.reject(new Error("quota")),
      remove: () => Promise.reject(new Error("quota")),
    };
    const store = createPageCacheStore(() => failing);

    await expect(store.loadScope("u:l")).resolves.toBeUndefined();
    await expect(store.write("u:l", "a", 1)).resolves.toBeUndefined();
    expect(store.read("a")).toBe(1);
    await expect(store.clear()).resolves.toBeUndefined();
  });

  it("没有 IndexedDB 时只用内存", async () => {
    const store = createPageCacheStore(() => null);

    await store.write("u:l", "a", 1);
    await store.loadScope("u:l");

    expect(store.read("a")).toBe(1);
  });
});

describe("页面缓存键", () => {
  it("网址条件按名字排序，去掉不影响数据的参数", () => {
    const search = normalizePageCacheSearch(
      new URLSearchParams("result=created&month=2026-12&flow=income"),
      ["result"],
    );

    expect(search).toBe("flow=income&month=2026-12");
    expect(buildPageCacheKey("u:l", "statistics", search)).toBe(
      "u:l|statistics|flow=income&month=2026-12",
    );
  });
});
