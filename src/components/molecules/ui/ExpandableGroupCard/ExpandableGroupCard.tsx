"use client";

import Box from "@mui/material/Box";
import Collapse from "@mui/material/Collapse";
import Typography from "@mui/material/Typography";
import type { ComponentProps, ReactNode } from "react";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import {
  ExpandableGroupHeader,
  expandableGroupContentInset,
} from "molecules/ui/ExpandableGroupHeader/ExpandableGroupHeader";
import { designTokens } from "theme/theme";

type ExpandableGroupCardProps = ComponentProps<typeof ExpandableGroupHeader> & {
  children: ReactNode;
  /** 立即收起（如拖动分组排序时），不播放折叠动画。 */
  collapseImmediately?: boolean;
  /** 有东西正拖到这张卡片上：虚线高亮。 */
  dropTarget?: boolean;
};

/**
 * 可展开的分组卡片：标题行 + 展开后的内容（与分组图标左边对齐）。
 * 商家管理的商家分类、分类管理的大分类共用。收起时不渲染内容。
 */
export function ExpandableGroupCard({
  children,
  collapseImmediately = false,
  dropTarget = false,
  ...headerProps
}: ExpandableGroupCardProps) {
  return (
    <DataItemCard
      data-drop-target={dropTarget || undefined}
      disablePadding
      sx={{
        overflow: "hidden",
        px: dataItemCardPadding,
        ...(dropTarget && {
          bgcolor: "action.hover",
          outline: "2px dashed",
          outlineColor: "primary.main",
        }),
      }}
    >
      <ExpandableGroupHeader {...headerProps} />
      <Collapse
        in={headerProps.expanded}
        timeout={collapseImmediately ? 0 : designTokens.motion.collapse}
        unmountOnExit
      >
        <Box
          sx={{
            // borderTop 会把颜色重置为文字色，颜色要写在它后面。
            borderTop: 1,
            borderColor: "divider",
            pl: expandableGroupContentInset,
            py: 0.5,
          }}
        >
          {children}
        </Box>
      </Collapse>
    </DataItemCard>
  );
}

/** 分组里还没有内容时的一行小字。 */
export function ExpandableGroupEmptyText({ children }: { children: string }) {
  return (
    <Typography color="textSecondary" sx={{ py: 1.5 }} variant="body2">
      {children}
    </Typography>
  );
}
