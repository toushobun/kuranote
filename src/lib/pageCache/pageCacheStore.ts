/**
 * 页面本地缓存（#1171 追加）：把「看」的页面上次拿到的数据存在手机里（IndexedDB），
 * 切页、返回、重开 App 时先显示上次内容，服务器的新数据到了再换上。
 * 只存页面数据，不存待上传的改动（那是 transactionSaveQueue 的事）。
 * 条目按「账号 + 账本」分开；退出登录时整库清空。
 */

export type PageCacheEntry = {
  data: unknown;
  key: string;
  savedAt: number;
  scope: string;
};

export type PageCacheStorage = {
  clear(): Promise<void>;
  listScope(scope: string): Promise<PageCacheEntry[]>;
  put(entry: PageCacheEntry): Promise<void>;
  remove(keys: string[]): Promise<void>;
};

/** 每个账号 + 账本最多留几条：明细按筛选条件分条，旧的多了就删掉最久没用的。 */
export const pageCacheMaxEntriesPerScope = 40;

const databaseName = "kuranote-page-cache";
const databaseVersion = 1;
const storeName = "pages";
const scopeIndex = "scope";

function requestToPromise<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function createIndexedDbPageCacheStorage(
  factory: IDBFactory,
): PageCacheStorage {
  let database: Promise<IDBDatabase> | null = null;
  function open() {
    database ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open(databaseName, databaseVersion);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore(storeName, {
          keyPath: "key",
        });
        store.createIndex(scopeIndex, "scope");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return database;
  }
  async function run<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest<T> | void,
  ) {
    const transaction = (await open()).transaction(storeName, mode);
    const completed = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    const request = operation(transaction.objectStore(storeName));
    const result = request ? await requestToPromise(request) : undefined;
    await completed;
    return result as T;
  }
  return {
    async clear() {
      await run("readwrite", (store) => store.clear());
    },
    async listScope(scope) {
      return run(
        "readonly",
        (store) =>
          store.index(scopeIndex).getAll(scope) as IDBRequest<PageCacheEntry[]>,
      );
    },
    async put(entry) {
      await run("readwrite", (store) => store.put(entry));
    },
    async remove(keys) {
      if (keys.length === 0) return;
      await run("readwrite", (store) => {
        for (const key of keys) store.delete(key);
      });
    },
  };
}

export function createMemoryPageCacheStorage(): PageCacheStorage {
  const entries = new Map<string, PageCacheEntry>();
  return {
    async clear() {
      entries.clear();
    },
    async listScope(scope) {
      return [...entries.values()].filter((entry) => entry.scope === scope);
    },
    async put(entry) {
      entries.set(entry.key, entry);
    },
    async remove(keys) {
      for (const key of keys) entries.delete(key);
    },
  };
}

/**
 * 内存镜像 + 持久化存储。页面读取走内存（同步，切页时不用等），
 * 打开 App 时按当前账号 + 账本从 IndexedDB 读一次进内存。
 */
export function createPageCacheStore(
  getStorage: () => PageCacheStorage | null,
) {
  const memory = new Map<string, PageCacheEntry>();
  const loadedScopes = new Map<string, Promise<void>>();
  const listeners = new Set<() => void>();
  let storage: PageCacheStorage | null | undefined;

  function resolveStorage() {
    if (storage === undefined) storage = getStorage();
    return storage;
  }
  function notify() {
    for (const listener of listeners) listener();
  }
  // 手机存储出错（隐私模式、空间不足）时只当没有缓存，不影响页面。
  async function safely<T>(operation: () => Promise<T>, fallback: T) {
    try {
      return await operation();
    } catch {
      return fallback;
    }
  }
  async function prune(scope: string) {
    const entries = [...memory.values()]
      .filter((entry) => entry.scope === scope)
      .sort((a, b) => b.savedAt - a.savedAt);
    const stale = entries.slice(pageCacheMaxEntriesPerScope);
    if (stale.length === 0) return;
    for (const entry of stale) memory.delete(entry.key);
    const target = resolveStorage();
    if (target) {
      await safely(
        () => target.remove(stale.map((entry) => entry.key)),
        undefined,
      );
    }
  }

  return {
    loadScope(scope: string) {
      const loaded = loadedScopes.get(scope);
      if (loaded) return loaded;
      const target = resolveStorage();
      const loading = (async () => {
        if (!target) return;
        const entries = await safely(() => target.listScope(scope), []);
        let changed = false;
        for (const entry of entries) {
          const current = memory.get(entry.key);
          // 读进来之前页面可能已经写了更新的数据，不要用旧的盖掉。
          if (current && current.savedAt >= entry.savedAt) continue;
          memory.set(entry.key, entry);
          changed = true;
        }
        if (changed) notify();
      })();
      loadedScopes.set(scope, loading);
      return loading;
    },
    read(key: string): unknown {
      return memory.get(key)?.data;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async write(scope: string, key: string, data: unknown) {
      const entry = { data, key, savedAt: Date.now(), scope };
      memory.set(key, entry);
      notify();
      const target = resolveStorage();
      if (target) await safely(() => target.put(entry), undefined);
      await prune(scope);
    },
    async clear() {
      memory.clear();
      loadedScopes.clear();
      notify();
      const target = resolveStorage();
      if (target) await safely(() => target.clear(), undefined);
    },
  };
}

export type PageCacheStore = ReturnType<typeof createPageCacheStore>;

/** App 里共用的一份。测试里换成内存存储。 */
export const pageCacheStore = createPageCacheStore(() =>
  typeof indexedDB === "undefined"
    ? null
    : createIndexedDbPageCacheStorage(indexedDB),
);

/** 缓存范围：账号 + 账本。没有账本时为 null（不缓存）。服务端 layout 也会调用。 */
export function buildPageCacheScope(userId: string, ledgerId: string | null) {
  return ledgerId ? `${userId}:${ledgerId}` : null;
}

/** 缓存条目的键：账号 + 账本 + 页面 + 网址条件。 */
export function buildPageCacheKey(
  scope: string,
  pageKey: string,
  search: string,
) {
  return `${scope}|${pageKey}|${search}`;
}

/** 网址条件按名字排序，去掉不影响页面数据的参数（保存结果提示、返回地址等）。 */
export function normalizePageCacheSearch(
  params: URLSearchParams,
  ignoredParams: readonly string[],
) {
  const entries = [...params.entries()]
    .filter(([name]) => !ignoredParams.includes(name))
    .sort(([a, av], [b, bv]) =>
      a === b ? av.localeCompare(bv) : a.localeCompare(b),
    );
  return new URLSearchParams(entries).toString();
}
