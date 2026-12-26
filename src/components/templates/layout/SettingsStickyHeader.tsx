"use client";

import Stack from "@mui/material/Stack";
import type { SxProps, Theme } from "@mui/material/styles";
import { useRef, type ReactNode } from "react";

import { useStickyHeaderBottomVar } from "./useStickyHeaderBottomVar";

/** 「我的」子页面固定置顶那一排的下缘，吸顶的分组标题（如操作记录的日期）停在它下面。 */
export const settingsStickyHeaderBottomVar = "--settings-sticky-header-bottom";

/** 写在这一排的父元素上，页面内容（兄弟节点）都能读到。 */
function findParent(header: HTMLElement) {
  return header.parentElement;
}

export function SettingsStickyHeader({
  children,
  sx,
}: {
  children: ReactNode;
  sx: SxProps<Theme>;
}) {
  const headerRef = useRef<HTMLDivElement>(null);
  useStickyHeaderBottomVar(
    headerRef,
    settingsStickyHeaderBottomVar,
    findParent,
  );
  return (
    <Stack ref={headerRef} spacing={{ xs: 2, sm: 2.5 }} sx={sx}>
      {children}
    </Stack>
  );
}
