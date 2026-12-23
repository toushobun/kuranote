import type { Theme } from "@mui/material/styles";
import { statusBarBlurClearance } from "theme/statusBarBlur";
import { designTokens } from "theme/theme";

// 不带 "use client"：加载骨架等服务端组件也能复用同一外框尺寸与标题栏。
export const wizardDialogPaperSx = {
  borderRadius: `${designTokens.radius.xl}px`,
  height: "min(760px, calc(100% - 64px))",
  maxWidth: 560,
  overflow: "hidden",
};

export const fullScreenWizardDialogPaperSx = { overflow: "hidden" };

/** 打开时不淡入、关闭时照常淡出（如记一笔从骨架切换过来时）。 */
export function enterlessTransitionDuration(theme: Theme) {
  return { enter: 0, exit: theme.transitions.duration.leavingScreen };
}

// 有顶部安全区时增加间距，避开 App 模式状态栏下方的模糊区域；无安全区仍为 8px。
export const fullScreenHeaderPaddingTop = `calc(env(safe-area-inset-top, 0px) + max(8px, ${statusBarBlurClearance}))`;

export const wizardDialogHeaderSx = {
  borderBottom: "1px solid",
  borderColor: "divider",
  flexShrink: 0,
  pb: 2,
  pt: fullScreenHeaderPaddingTop,
  px: { xs: 1, sm: 2 },
};

// 标题栏下方没有其他内容（如进度条）时收紧下边距。
export const wizardDialogTitleOnlyHeaderSx = { pb: 1 };
export const wizardDialogTitleOnlyRowSx = { mb: 0 };

// 关闭按钮在左、标题居中：右侧留出与按钮等宽的空列。
export const wizardDialogTitleRowSx = {
  alignItems: "center",
  display: "grid",
  gridTemplateColumns: "40px 1fr 40px",
  mb: 1.5,
};

export const wizardDialogTitleSx = {
  color: "text.primary",
  fontSize: 17,
  fontWeight: 900,
  textAlign: "center",
};
