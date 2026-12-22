import type { TransactionSaveQueueEntry } from "./types";

/** 待上传记账的持久化存储；关掉 App、重启手机后仍能读回来继续上传。 */
export interface TransactionSaveQueueStorage {
  list(): Promise<TransactionSaveQueueEntry[]>;
  put(entry: TransactionSaveQueueEntry): Promise<void>;
  remove(id: string): Promise<void>;
  clear(): Promise<void>;
}

const databaseName = "kuranote";
const databaseVersion = 1;
const storeName = "transactionSaveQueue";

function requestToPromise<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function openDatabase(factory: IDBFactory) {
  const request = factory.open(databaseName, databaseVersion);
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(storeName)) {
      request.result.createObjectStore(storeName, { keyPath: "id" });
    }
  };
  return requestToPromise(request);
}

/** IndexedDB 存储（#1270）：只存还没传到服务器的保存，传完即删。 */
export function createIndexedDbQueueStorage(
  factory: IDBFactory,
): TransactionSaveQueueStorage {
  let database: Promise<IDBDatabase> | null = null;
  async function run<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest<T>,
  ) {
    database ??= openDatabase(factory);
    const transaction = (await database).transaction(storeName, mode);
    // 先挂上完成事件再等请求，写入要等事务提交后才算保存成功。
    const completed = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    const result = await requestToPromise(
      operation(transaction.objectStore(storeName)),
    );
    await completed;
    return result;
  }
  return {
    async list() {
      const entries = await run(
        "readonly",
        (store) => store.getAll() as IDBRequest<TransactionSaveQueueEntry[]>,
      );
      return entries.sort((a, b) => a.createdAt - b.createdAt);
    },
    async put(entry) {
      await run("readwrite", (store) => store.put(entry));
    },
    async remove(id) {
      await run("readwrite", (store) => store.delete(id));
    },
    async clear() {
      await run("readwrite", (store) => store.clear());
    },
  };
}

/** 浏览器不支持 IndexedDB（或测试）时的内存存储，只在页面开着期间有效。 */
export function createMemoryQueueStorage(
  initial: TransactionSaveQueueEntry[] = [],
): TransactionSaveQueueStorage {
  const entries = new Map(initial.map((entry) => [entry.id, entry]));
  return {
    async list() {
      return [...entries.values()].sort((a, b) => a.createdAt - b.createdAt);
    },
    async put(entry) {
      entries.set(entry.id, entry);
    },
    async remove(id) {
      entries.delete(id);
    },
    async clear() {
      entries.clear();
    },
  };
}
