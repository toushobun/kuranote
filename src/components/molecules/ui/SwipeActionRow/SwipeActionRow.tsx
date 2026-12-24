"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import type { SxProps, Theme } from "@mui/material/styles";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";

import { navigationPressBleedVar } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import {
  elementCenter,
  isPlainLeftClick,
  useNavigationTransition,
} from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { designTokens } from "theme/theme";

import { useSwipeActionRow } from "./useSwipeActionRow";

const { actionWidth, settle } = designTokens.motion.swipeActions;
const { easing } = designTokens.motion.navigationPush;

/** 列表底色不是卡片底色时（如明细页），由列表设置这个变量，露出按钮时行保持原来的底色。 */
export const swipeActionRowBackgroundVar = "--swipe-action-row-bg";

export type SwipeAction = {
  key: string;
  label: string;
  tone: "delete" | "neutral";
} & (
  | { href?: never; onClick: () => void }
  /**
   * 打开另一个页面的操作（如复制后打开记一笔）。
   * reveal：新页面从这个按钮中心圆形展开（打开全屏的新建页面时用，#1383）。
   */
  | { href: string; onClick?: never; reveal?: boolean }
);

/**
 * 列表行左滑露出快捷操作（#1387）。没有操作时原样显示内容。
 * 按钮藏在行下面，左滑时露出；点按钮先收回这一行再执行。
 */
export function SwipeActionRow({
  actions,
  children,
  sx,
}: {
  actions: SwipeAction[];
  children: ReactNode;
  sx?: SxProps<Theme>;
}) {
  if (actions.length === 0) return children;
  return (
    <SwipeActionRowInner actions={actions} sx={sx}>
      {children}
    </SwipeActionRowInner>
  );
}

function SwipeActionRowInner({
  actions,
  children,
  sx,
}: {
  actions: SwipeAction[];
  children: ReactNode;
  sx?: SxProps<Theme>;
}) {
  const { actionsRef, close, contentRef, handlers, open, rootRef } =
    useSwipeActionRow(actions.length);
  const startNavigation = useNavigationTransition();
  return (
    <Box
      ref={rootRef}
      {...handlers}
      sx={[rootSx, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      <Box
        ref={actionsRef}
        aria-hidden={!open}
        className="swipe-actions"
        inert={!open}
        sx={actionsSx}
      >
        {actions.map((action) => (
          <ButtonBase
            key={action.key}
            {...(action.href
              ? { component: Link, href: action.href }
              : { component: "button" })}
            onClick={(event: MouseEvent<HTMLElement>) => {
              // 先在按钮还露着时取圆心、截下旧画面，再收回这一行。
              if (
                action.href &&
                action.reveal &&
                startNavigation &&
                isPlainLeftClick(event) &&
                startNavigation(
                  action.href,
                  "expand",
                  elementCenter(event.currentTarget),
                )
              )
                event.preventDefault();
              close();
              action.onClick?.();
            }}
            sx={[
              actionButtonSx,
              action.tone === "delete"
                ? { bgcolor: "error.main", color: "error.contrastText" }
                : { bgcolor: "grey.500", color: "common.white" },
            ]}
          >
            {action.label}
          </ButtonBase>
        ))}
      </Box>
      <Box ref={contentRef} className="swipe-content" sx={contentSx}>
        {children}
      </Box>
    </Box>
  );
}

const transition = `${settle}ms ${easing}`;

// 列表让按下颜色延伸到边缘时（如明细手机上盖到屏幕边），左滑的整行也一起延伸到边缘。
const bleed = `var(${navigationPressBleedVar}, 0px)`;

const rootSx = {
  // isolation：按钮与内容的叠放只在这一行里比较。
  isolation: "isolate",
  mx: `calc(-1 * ${bleed})`,
  overflow: "hidden",
  position: "relative",
  // 拖动时跟手，不加过渡。
  '&[data-swipe-dragging="true"] > .swipe-content, &[data-swipe-dragging="true"] > .swipe-actions':
    { transition: "none" },
  '&[data-swipe-revealed="true"] > .swipe-actions': { visibility: "visible" },
  // 露出按钮时内容要有底色，才能盖住下面的按钮。
  '&[data-swipe-revealed="true"] > .swipe-content': {
    bgcolor: `var(${swipeActionRowBackgroundVar}, var(--user-theme-card-bg, var(--mui-palette-background-paper)))`,
  },
  // 一开始左滑就去掉链接的按下颜色（暖棕状态层），行保持原来的底色。
  '&[data-swipe-revealed="true"] > .swipe-content .MuiButtonBase-root::before':
    { opacity: "0 !important", transition: "none !important" },
  // 拉满后继续拉：按钮盖在行上面变宽。
  '&[data-swipe-stretched="true"] > .swipe-actions': { zIndex: 2 },
  "@media (prefers-reduced-motion: reduce)": {
    "& > .swipe-content, & > .swipe-actions": { transition: "none" },
  },
} as const;

const actionsSx = {
  bottom: 0,
  display: "flex",
  overflow: "hidden",
  position: "absolute",
  right: 0,
  top: 0,
  transition: `width ${transition}`,
  // 收着时完全藏起，免得圆角边缘透出按钮颜色。
  visibility: "hidden",
  width: 0,
  zIndex: 0,
} as const;

const actionButtonSx = {
  flex: "1 1 0",
  fontSize: 14,
  fontWeight: 700,
  minWidth: 0,
  overflow: "hidden",
  // 变窄时文字保持一行，放不下的部分裁掉。
  whiteSpace: "nowrap",
  width: actionWidth,
} as const;

const contentSx = {
  position: "relative",
  px: bleed,
  transition: `transform ${transition}`,
  zIndex: 1,
} as const;
