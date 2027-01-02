"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";

import { pageCacheStore } from "./pageCacheStore";

const PageCacheScopeContext = createContext<string | null>(null);

/**
 * 当前账号 + 账本（#1171 本地缓存）。没有账本时为 null，页面不读也不写缓存。
 * 挂在受保护页面的 layout 上，切页时不会重新挂载。
 */
export function PageCacheScopeProvider({
  children,
  scope,
}: {
  children: ReactNode;
  scope: string | null;
}) {
  useEffect(() => {
    if (scope) void pageCacheStore.loadScope(scope);
  }, [scope]);

  return (
    <PageCacheScopeContext.Provider value={scope}>
      {children}
    </PageCacheScopeContext.Provider>
  );
}

export function usePageCacheScope() {
  return useContext(PageCacheScopeContext);
}
