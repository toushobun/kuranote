"use client";

import Button from "@mui/material/Button";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";

import { designTokens } from "theme/theme";

type BottomNavButtonProps = {
  href: string;
  icon?: ReactNode;
  label: string;
  /** 调用 preventDefault 即接管跳转（如带转场动画跳转），Link 不再跳转。 */
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  /** 真的开始站内跳转时调用（被未保存守卫拦下、新标签页打开时不调用）。 */
  onNavigate?: () => void;
  selected: boolean;
};

export function BottomNavButton({
  href,
  icon,
  label,
  onClick,
  onNavigate,
  selected,
}: BottomNavButtonProps) {
  return (
    <Button
      aria-current={selected ? "page" : undefined}
      component={Link}
      href={href}
      onClick={onClick}
      onNavigate={onNavigate}
      size="small"
      variant="text"
      sx={{
        alignItems: "center",
        bgcolor: selected
          ? "var(--user-theme-bottom-nav-active-bg)"
          : "transparent",
        borderRadius: `${designTokens.radius.md}px`,
        color: selected
          ? "var(--user-theme-bottom-nav-active)"
          : "var(--user-theme-bottom-nav-inactive)",
        display: "inline-flex",
        flexDirection: "column",
        fontWeight: selected ? 700 : 500,
        gap: icon ? 0.25 : 0,
        minWidth: 52,
      }}
    >
      {icon}
      {label}
    </Button>
  );
}
