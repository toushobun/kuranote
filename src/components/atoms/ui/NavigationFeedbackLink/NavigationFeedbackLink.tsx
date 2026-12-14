"use client";

import ButtonBase from "@mui/material/ButtonBase";
import type { SxProps, Theme } from "@mui/material/styles";
import Link, { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

import { designTokens } from "theme/theme";

import { useNavigationTap } from "./useNavigationTap";

const tapColor = `color-mix(in srgb, var(--user-theme-action-text, ${designTokens.color.brand.main}) ${designTokens.opacity.navigationTap * 100}%, transparent)`;
const pressedSelector = '[data-navigation-pressed="true"]';
const pendingSelector = '[data-navigation-pending="true"]';
const linkSelector = "[data-navigation-link]";

export const navigationFeedbackLinkSx = {
  WebkitTapHighlightColor: "transparent",
  "&:focus-visible, &.Mui-focusVisible": {
    outline: "2px solid var(--user-theme-action-text, currentColor)",
    outlineOffset: "-2px",
  },
  [`&${pressedSelector}, &:has(> ${pendingSelector})`]: {
    backgroundColor: tapColor,
    // 账户卡片本身有不透明的纸面背景，反馈也要覆盖纸面。
    "& > .MuiPaper-root": {
      backgroundImage: `linear-gradient(${tapColor}, ${tapColor})`,
    },
  },
} as const;

// 商家卡片内还有独立网址、别名和拖动操作，只让编辑链接触发整卡反馈。
export const navigationFeedbackCardSx = {
  [`&:has(${linkSelector}${pressedSelector}, ${linkSelector} > ${pendingSelector})`]:
    {
      backgroundImage: `linear-gradient(${tapColor}, ${tapColor})`,
      [`& ${linkSelector}`]: { backgroundColor: "transparent" },
    },
} as const;

type NavigationFeedbackLinkProps = {
  href: string;
  children?: ReactNode;
  sx?: SxProps<Theme>;
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

function NavigationPendingMarker() {
  const { pending } = useLinkStatus();
  return <span hidden data-navigation-pending={pending || undefined} />;
}

/** 保留 Next Link 原有导航行为；反馈不拦截点击、不延迟跳转。 */
export function NavigationFeedbackLink({
  href,
  children,
  sx,
  ...props
}: NavigationFeedbackLinkProps) {
  const { pressed, handlers } = useNavigationTap();

  return (
    <ButtonBase
      component={Link}
      href={href}
      disableRipple
      data-navigation-link=""
      data-navigation-pressed={pressed || undefined}
      sx={[...(Array.isArray(sx) ? sx : [sx]), navigationFeedbackLinkSx]}
      {...handlers}
      {...props}
    >
      {children}
      <NavigationPendingMarker />
    </ButtonBase>
  );
}
