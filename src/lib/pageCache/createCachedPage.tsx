"use client";

import { useSearchParams } from "next/navigation";
import {
  useEffect,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";

import { PageRefreshingIndicator } from "atoms/ui/PageRefreshingIndicator/PageRefreshingIndicator";

import { usePageCacheScope } from "./PageCacheScope";
import { PageRefreshingContext } from "./PageRefreshing";
import {
  buildPageCacheKey,
  normalizePageCacheSearch,
  pageCacheStore,
} from "./pageCacheStore";

type CachedPageOptions = {
  /** 不影响页面数据的网址参数（保存结果提示、返回地址等），不参与区分缓存。 */
  ignoredParams?: readonly string[];
  /**
   * 「获取最新信息」放哪：fixed = 右上角（默认）；
   * inline = 模板标题旁自己放 PageRefreshingStatus（右上角有按钮的页面）。
   */
  indicator?: "fixed" | "inline";
};

function usePageCacheKey(pageKey: string, ignoredParams: readonly string[]) {
  const scope = usePageCacheScope();
  const searchParams = useSearchParams();
  if (!scope) return { key: null, scope: null };
  const search = normalizePageCacheSearch(
    new URLSearchParams(searchParams?.toString() ?? ""),
    ignoredParams,
  );
  return { key: buildPageCacheKey(scope, pageKey, search), scope };
}

const subscribe = (listener: () => void) => pageCacheStore.subscribe(listener);
const readNothing = () => undefined;

/**
 * 给一个「看」的页面接上本地缓存（#1171 追加）。
 * - View：page.tsx 用，渲染模板，并把这次的页面数据存起来。
 * - Fallback：loading.tsx 用，有上次的数据就先用它渲染模板，并显示「获取最新信息」；
 *   没有就显示原来的骨架（children）。服务器的页面一到，Next 会把它整个换掉。
 * 模板的参数分两份：data 是会变的页面数据（存进缓存），staticProps 是 Server Action 等固定参数
 * （page 与 loading 各自传，不进缓存）。
 */
export function createCachedPage<TStatic extends object, TData extends object>(
  pageKey: string,
  Template: ComponentType<TStatic & TData>,
  { ignoredParams = [], indicator = "fixed" }: CachedPageOptions = {},
) {
  function CachedPageView({
    cacheable = true,
    data,
    staticProps,
  }: {
    cacheable?: boolean;
    data: TData;
    staticProps: TStatic;
  }) {
    const { key, scope } = usePageCacheKey(pageKey, ignoredParams);
    useEffect(() => {
      if (cacheable && key && scope)
        void pageCacheStore.write(scope, key, data);
    }, [cacheable, data, key, scope]);

    return <Template {...staticProps} {...data} />;
  }

  function CachedPageFallback({
    children,
    staticProps,
  }: {
    children: ReactNode;
    staticProps: TStatic;
  }) {
    const { key } = usePageCacheKey(pageKey, ignoredParams);
    const cached = useSyncExternalStore(
      subscribe,
      () => (key ? (pageCacheStore.read(key) as TData | undefined) : undefined),
      readNothing,
    );
    if (!cached) return children;

    return (
      <PageRefreshingContext.Provider value>
        <Template {...staticProps} {...cached} />
        {indicator === "fixed" ? (
          <PageRefreshingIndicator placement="fixed" />
        ) : null}
      </PageRefreshingContext.Provider>
    );
  }

  return { CachedPageFallback, CachedPageView };
}
