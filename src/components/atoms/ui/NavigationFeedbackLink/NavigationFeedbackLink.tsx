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
import { rowPressColors } from "theme/actionHoverSx";
import { designTokens } from "theme/theme";

import { useNavigationPress } from "./useNavigationPress";

const { pressRelease } = designTokens.motion.navigationPush;

/** 列表容器的左右内边距：按下颜色往两侧延伸这么多，贴到卡片 / 列表边缘。 */
export const navigationPressBleedVar = "--navigation-press-bleed";

export const navigationFeedbackLinkSx = {
  WebkitTapHighlightColor: "transparent",
  // 按下颜色画在 ::before 上、内容之下（isolation 让 z-index -1 不跑出链接）。
  isolation: "isolate",
  "&::before": {
    backgroundColor: rowPressColors.pressed,
    borderRadius: "inherit",
    content: '""',
    inset: `0 calc(-1 * var(${navigationPressBleedVar}, 0px))`,
    opacity: 0,
    pointerEvents: "none",
    position: "absolute",
    transition: `opacity ${pressRelease}ms ease-out`,
    zIndex: -1,
    "@media (prefers-reduced-motion: reduce)": { transition: "none" },
  },
  "@media (hover: hover)": {
    // 悬停为按下的一半深度（文字色 5%）。
    "&:hover::before": {
      opacity: designTokens.opacity.rowHover / designTokens.opacity.rowPressed,
    },
  },
  "&:focus-visible, &.Mui-focusVisible": {
    outline: "2px solid var(--user-theme-action-text, currentColor)",
    outlineOffset: "-2px",
  },
  // 与展开行同一种按下颜色（文字色 10% 的状态层），盖满整行 / 整张卡片。
  '&[data-navigation-pressed="true"]::before': {
    opacity: 1,
    transition: "none",
  },
  // 账户卡片本身有不透明的纸面背景，颜色叠在纸面上（不画 ::before，免得圆角外露出方角）。
  "&:has(> .MuiPaper-root)::before": { display: "none" },
  '&[data-navigation-pressed="true"] > .MuiPaper-root': {
    backgroundImage: `linear-gradient(${rowPressColors.pressed}, ${rowPressColors.pressed})`,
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
  /** 新页进来的方式：默认从右推入；expand = 从点击位置圆形放大（首页快捷入口等）。 */
  direction?: "forward" | "expand";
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
 * 进入下一页的列表项 / 卡片共用链接：按下整行叠暖棕状态层，点击后新页从右推入。
 * 不延迟跳转；颜色保持到当前页被替换（守卫取消、同一页面时恢复）。
 */
export function NavigationFeedbackLink({
  href,
  children,
  sx,
  direction = "forward",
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
  const startTransition = useNavigationTransitionClick(href, direction);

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
    startTransition(event);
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
