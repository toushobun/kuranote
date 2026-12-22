"use client";

import ButtonBase from "@mui/material/ButtonBase";
import type { SxProps, Theme } from "@mui/material/styles";
import Link from "next/link";
import type { ReactNode } from "react";

export const navigationFeedbackLinkSx = {
  WebkitTapHighlightColor: "transparent",
  "&:focus-visible, &.Mui-focusVisible": {
    outline: "2px solid var(--user-theme-action-text, currentColor)",
    outlineOffset: "-2px",
  },
} as const;

type NavigationFeedbackLinkProps = {
  href: string;
  children?: ReactNode;
  sx?: SxProps<Theme>;
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

/**
 * 进入下一页的列表项 / 卡片共用链接。
 * 点击框大小形状各不相同，不在点到的那一项上画背景块（撤回 #1194 的主题色高亮）。
 */
export function NavigationFeedbackLink({
  href,
  children,
  sx,
  ...props
}: NavigationFeedbackLinkProps) {
  return (
    <ButtonBase
      component={Link}
      href={href}
      disableRipple
      sx={[...(Array.isArray(sx) ? sx : [sx]), navigationFeedbackLinkSx]}
      {...props}
    >
      {children}
    </ButtonBase>
  );
}
