import type { Theme } from "@mui/material/styles";

import { dataItemCardPadding } from "atoms/ui/DataItemCard";

/** 列表行（ManagedListRow 等）内容的左右缩进，由放行的容器设置。 */
export const listRowInsetVar = {
  left: "--managed-row-pl",
  right: "--managed-row-pr",
};

type InsetPx = { xs: number; sm: number };

/**
 * 放 ManagedListRow 的容器用：行（按下颜色、左滑）贴满容器宽度，
 * 内容按 left / right 缩进（卡片内边距、分组里再加上与分组图标对齐的缩进）。
 */
export function listRowInsetSx(left: InsetPx, right: InsetPx) {
  return (theme: Theme) => ({
    [listRowInsetVar.left]: `${left.xs}px`,
    [listRowInsetVar.right]: `${right.xs}px`,
    [theme.breakpoints.up("sm")]: {
      [listRowInsetVar.left]: `${left.sm}px`,
      [listRowInsetVar.right]: `${right.sm}px`,
    },
  });
}

/** 与行内容同样缩进的其他内容（如分组里的空提示、多选时的勾选行）。 */
export const listRowInsetPaddingSx = {
  pl: `var(${listRowInsetVar.left}, 0px)`,
  pr: `var(${listRowInsetVar.right}, 0px)`,
} as const;

/** 卡片内边距（px）。 */
export const dataItemCardPaddingPx = {
  xs: dataItemCardPadding.xs * 8,
  sm: dataItemCardPadding.sm * 8,
};

/** 卡片（disablePadding）里直接放行：内容按卡片内边距缩进。 */
export const dataItemCardListRowInsetSx = listRowInsetSx(
  dataItemCardPaddingPx,
  dataItemCardPaddingPx,
);
