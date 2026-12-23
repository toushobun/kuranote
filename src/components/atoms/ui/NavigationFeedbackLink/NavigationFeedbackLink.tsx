"use client";

import ButtonBase from "@mui/material/ButtonBase";
import type { SxProps, Theme } from "@mui/material/styles";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";

import {
  isPlainLeftClick,
  useNavigationTransitionClick,
} from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { mergePressHandlers, useLongPress } from "lib/react/useLongPress";
import { designTokens } from "theme/theme";

import { useNavigationPress } from "./useNavigationPress";

const { pressRelease } = designTokens.motion.navigationPush;

export const navigationFeedbackLinkSx = {
  WebkitTapHighlightColor: "transparent",
  transition: `opacity ${pressRelease}ms ease-out`,
  "&:focus-visible, &.Mui-focusVisible": {
    outline: "2px solid var(--user-theme-action-text, currentColor)",
    outlineOffset: "-2px",
  },
  // 按下时只让内容变淡，不画背景块：点击框大小形状各不相同也不会别扭。
  '&[data-navigation-pressed="true"]': {
    opacity: designTokens.opacity.navigationPressed,
    transition: "none",
  },
} as const;

// 能长按的链接：iPhone 上不弹出链接预览菜单，也不选中文字。
const longPressLinkSx = {
  userSelect: "none",
  WebkitTouchCallout: "none",
  WebkitUserSelect: "none",
} as const;

type NavigationFeedbackLinkProps = {
  href: string;
  children?: ReactNode;
  sx?: SxProps<Theme>;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** 长按时调用（如进入多选，#1327）；长按后的这次点击不跳转。 */
  onLongPress?: () => void;
};

function navigatesAway(event: MouseEvent, href: string) {
  if (!isPlainLeftClick(event)) return false;
  const current = new URL(window.location.href);
  const target = new URL(href, current);
  return (
    target.origin === current.origin &&
    (target.pathname !== current.pathname || target.search !== current.search)
  );
}

/**
 * 进入下一页的列表项 / 卡片共用链接：按下内容变淡，点击后新页从右推入。
 * 不延迟跳转；变淡保持到当前页被替换（守卫取消、同一页面时恢复）。
 */
export function NavigationFeedbackLink({
  href,
  children,
  sx,
  onLongPress,
  ...props
}: NavigationFeedbackLinkProps) {
  const { pressed, hold, release, handlers } = useNavigationPress();
  const longPress = useLongPress(
    onLongPress
      ? () => {
          release();
          onLongPress();
        }
      : undefined,
  );
  const pushForward = useNavigationTransitionClick(href, "forward");

  function handleClick(event: MouseEvent) {
    if (longPress.consumeClick()) {
      event.preventDefault();
      release();
      return;
    }
    if (!navigatesAway(event, href)) {
      release();
      return;
    }
    hold();
    pushForward(event);
  }

  return (
    <ButtonBase
      component={Link}
      href={href}
      disableRipple
      data-navigation-pressed={pressed || undefined}
      sx={[
        ...(Array.isArray(sx) ? sx : [sx]),
        navigationFeedbackLinkSx,
        Boolean(onLongPress) && longPressLinkSx,
      ]}
      {...mergePressHandlers(handlers, longPress.handlers)}
      onClick={handleClick}
      {...props}
    >
      {children}
    </ButtonBase>
  );
}
