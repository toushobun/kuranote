"use client";

import DragIndicatorRoundedIcon from "@mui/icons-material/DragIndicatorRounded";
import IconButton, { type IconButtonProps } from "@mui/material/IconButton";

import { translate } from "i18n/translate";
import { touchTargetSx } from "theme/touchTarget";
import type { SortableHandleProps } from "../SortableItem";

export function SortableDragHandle({
  name,
  handleProps,
  sx,
}: {
  name: string;
  handleProps: SortableHandleProps;
  sx?: IconButtonProps["sx"];
}) {
  return (
    <IconButton
      {...handleProps}
      aria-label={translate("sortable.handleLabel", { name })}
      // 从把手开始的手势只用于拖动排序，不触发列表行左滑（#1387）。
      data-swipe-ignore=""
      size="small"
      sx={[
        { ...touchTargetSx, cursor: "grab", touchAction: "none" },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      type="button"
    >
      <DragIndicatorRoundedIcon fontSize="small" />
    </IconButton>
  );
}
