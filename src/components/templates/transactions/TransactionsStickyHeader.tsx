"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

import Box from "@mui/material/Box";

import { transactionListStickyTopVar } from "organisms/transactions/TransactionMonthList/transactionListStickyTop";

import { transactionPagePaddingTop } from "./transactionsPageLayout";

/**
 * 明细 / 搜索页顶部一排（标题、选择、搜索、筛选或搜索框）一直停在页面顶部。
 * 停靠位置就是它原本的位置，页面在顶端时不会移动；吸顶的月份标题停在它下面。
 */
export function TransactionsStickyHeader({
  children,
}: {
  children: ReactNode;
}) {
  const headerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const header = headerRef.current;
    const frame = header?.closest<HTMLElement>("[data-page-background]");
    if (!header || !frame) return;

    // 月份标题的停靠位置 = 这一排的停靠位置 + 这一排的高度。
    const update = () => {
      const top = Number.parseFloat(globalThis.getComputedStyle(header).top);
      const offset = (Number.isFinite(top) ? top : 0) + header.offsetHeight;
      frame.style.setProperty(transactionListStickyTopVar, `${offset}px`);
    };

    update();
    // 选择模式切换等会改变这一排的高度；不支持 ResizeObserver 的环境只在窗口尺寸变化时更新。
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(header);
    globalThis.addEventListener("resize", update);
    return () => {
      observer?.disconnect();
      globalThis.removeEventListener("resize", update);
      frame.style.removeProperty(transactionListStickyTopVar);
    };
  }, []);

  return (
    <Box ref={headerRef} sx={stickyHeaderSx}>
      {children}
    </Box>
  );
}

const stickyHeaderSx = {
  bgcolor: "var(--user-theme-tx-page-bg)",
  position: "sticky",
  // 与页面顶部内边距一致（AppShell 顶部安全区 + 明细页 pt），停在原位。
  top: {
    xs: `calc(env(safe-area-inset-top, 0px) + ${transactionPagePaddingTop.xs})`,
    sm: `calc(env(safe-area-inset-top, 0px) + ${transactionPagePaddingTop.sm})`,
  },
  zIndex: 3,
  // 盖住这一排上方（状态栏一带），滚动内容不从上面透出。
  "&::before": {
    bgcolor: "inherit",
    bottom: "100%",
    content: '""',
    height: "100vh",
    left: 0,
    position: "absolute",
    right: 0,
  },
} as const;
