"use client";

import { createContext, useContext } from "react";

import { PageRefreshingIndicator } from "atoms/ui/PageRefreshingIndicator/PageRefreshingIndicator";

/** 正在显示上次内容、等服务器新数据（#1171 本地缓存）。 */
export const PageRefreshingContext = createContext(false);

/**
 * 页面标题旁的「获取最新信息」：右上角已经有按钮的页面（明细、统计）放在标题右边，
 * 不盖住按钮。只在先显示上次内容时出现。
 */
export function PageRefreshingStatus() {
  const refreshing = useContext(PageRefreshingContext);
  return refreshing ? <PageRefreshingIndicator placement="inline" /> : null;
}
