"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";

import { designTokens } from "theme/theme";

const indicator = designTokens.motion.bottomNavigationIndicator;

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
      // 选中底色由底部导航统一滑动，不再叠一层灰色波纹（会出现两个框）。
      disableRipple
      href={href}
      onClick={onClick}
      onNavigate={onNavigate}
      size="small"
      variant="text"
      sx={{
        alignItems: "center",
        borderRadius: `${designTokens.radius.md}px`,
        color: selected
          ? "var(--user-theme-bottom-nav-active)"
          : "var(--user-theme-bottom-nav-inactive)",
        display: "inline-flex",
        flexDirection: "column",
        fontWeight: selected ? 700 : 500,
        gap: icon ? 0.25 : 0,
        minWidth: 52,
        // 选中底色由底部导航统一画一块在按钮下面滑动，按钮本身叠在上面。
        position: "relative",
        zIndex: 1,
      }}
    >
      {icon ? (
        <Box
          component="span"
          sx={{
            display: "inline-flex",
            "& img": { pointerEvents: "none" },
            transform: selected ? "translateY(-2px) scale(1.15)" : "none",
            transition: `transform ${indicator.iconPop}ms ${indicator.spring}`,
            "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          }}
        >
          {icon}
        </Box>
      ) : null}
      {label}
    </Button>
  );
}
