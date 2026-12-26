"use client";

import { useRef, type ReactNode } from "react";

import Box from "@mui/material/Box";

import { transactionListStickyTopVar } from "organisms/transactions/TransactionMonthList/transactionListStickyTop";

import { createStickyPageHeaderSx } from "templates/layout/stickyPageHeaderSx";
import { useStickyHeaderBottomVar } from "templates/layout/useStickyHeaderBottomVar";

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
  useStickyHeaderBottomVar(
    headerRef,
    transactionListStickyTopVar,
    findPageFrame,
  );

  return (
    <Box ref={headerRef} sx={stickyHeaderSx}>
      {children}
    </Box>
  );
}

// 月份标题的停靠位置写在整页外框上（列表不在这一排的兄弟节点里）。
function findPageFrame(header: HTMLElement) {
  return header.closest<HTMLElement>("[data-page-background]");
}

// 与页面顶部内边距一致（AppShell 顶部安全区 + 明细页 pt），停在原位。
const stickyHeaderSx = createStickyPageHeaderSx({
  background: { bgcolor: "var(--user-theme-tx-page-bg)" },
  coverHeight: "100vh",
  top: {
    sm: `calc(env(safe-area-inset-top, 0px) + ${transactionPagePaddingTop.sm})`,
    xs: `calc(env(safe-area-inset-top, 0px) + ${transactionPagePaddingTop.xs})`,
  },
});
