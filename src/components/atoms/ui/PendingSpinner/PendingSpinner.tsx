"use client";

import CircularProgress, {
  type CircularProgressProps,
} from "@mui/material/CircularProgress";
import type { ReactNode } from "react";

import { usePendingIndicator } from "atoms/ui/ActionButton/usePendingIndicator";

type PendingSpinnerProps = {
  /** 平时显示的内容（勾选图标等）；处理中时换成小转圈。 */
  children?: ReactNode;
  color?: CircularProgressProps["color"];
  pending: boolean;
  size?: number;
  sx?: CircularProgressProps["sx"];
};

/**
 * 即时生效控件的处理中小转圈：与 ActionButton 相同，持续 150ms 才出现、出现后至少保持 400ms，
 * 快速完成的保存不会闪一下。
 */
export function PendingSpinner({
  children = null,
  color = "inherit",
  pending,
  size = 16,
  sx,
}: PendingSpinnerProps) {
  const visible = usePendingIndicator(pending);

  return visible ? (
    <CircularProgress
      aria-hidden
      color={color}
      data-testid="pending-spinner"
      size={size}
      sx={sx}
    />
  ) : (
    children
  );
}

/** 放在开关左侧时的样式（账本功能开关、首页问候语等共用）。 */
export const switchPendingSpinnerSx = {
  color: "text.secondary",
  flexShrink: 0,
  mr: 1,
} as const;
