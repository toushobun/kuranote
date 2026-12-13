"use client";

import { useTheme } from "@mui/material/styles";
import { useState, type CSSProperties } from "react";
import { useLockWindowScroll } from "./useLockWindowScroll";
import { useVisualViewportInset } from "./useVisualViewportInset";

export function useKeyboardAwareSheet(
  open: boolean,
  component: "MuiDrawer" | "MuiDialog",
) {
  const theme = useTheme();
  // 动态主题的浮层底色可能与普通 Paper 不同。
  const paperOverride = theme.components?.[component]?.styleOverrides?.paper;
  const paperColor =
    paperOverride &&
    typeof paperOverride === "object" &&
    "backgroundColor" in paperOverride &&
    typeof paperOverride.backgroundColor === "string"
      ? paperOverride.backgroundColor
      : theme.palette.background.paper;
  const viewport = useVisualViewportInset(open);
  useLockWindowScroll(open);
  const [lastOpenViewport, setLastOpenViewport] = useState(viewport);
  if (open && viewport !== lastOpenViewport) {
    setLastOpenViewport(viewport);
  }
  // 退出动画期间保留关闭前的布局，避免先掉回屏幕底部再退出。
  const { inset, height } = open ? viewport : lastOpenViewport;
  if (inset <= 0 || height === null) return {};

  const sheetPaperStyle = {
    maxHeight: height * 0.9,
    "--bottom-sheet-safe-area-bottom": "0px",
    // 只在底边外绘制补色，不占布局、不被 paper 的 overflow 裁切。
    borderImageSource: `linear-gradient(${paperColor}, ${paperColor})`,
    borderImageSlice: "0 0 100% 0",
    borderImageWidth: `0 0 ${inset}px 0`,
    borderImageOutset: `0 0 ${inset}px 0`,
    borderImageRepeat: "stretch",
  } as CSSProperties;
  const drawerPaperStyle: CSSProperties = {
    ...sheetPaperStyle,
    bottom: inset,
  };
  // Dialog 的 Paper 在容器内布局；移动容器即可兼顾贴底、居中和全屏。
  const containerStyle: CSSProperties = {
    position: "absolute",
    bottom: inset,
    height,
    left: 0,
    right: 0,
  };
  return { sheetPaperStyle, drawerPaperStyle, containerStyle };
}
