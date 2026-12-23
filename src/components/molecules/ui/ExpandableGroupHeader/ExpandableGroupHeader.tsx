"use client";

import KeyboardArrowRightRoundedIcon from "@mui/icons-material/KeyboardArrowRightRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { KuraItemIcon } from "atoms/icons";
import type { KuraItemIconName } from "config/kuraItemIcons";
import { expandableGroupText } from "config/expandableGroupText";
import {
  dataItemCardPadding,
  dataItemCardRowBleedSx,
} from "atoms/ui/DataItemCard";
import { rowPressWithinSx } from "theme/actionHoverSx";
import { designTokens } from "theme/theme";

type ExpandableGroupHeaderProps = {
  /** 右侧的编辑、拖动等操作。 */
  actions?: ReactNode;
  /** 名称下方的小字（「N 个小分类」「N 个商家」等）。 */
  caption?: ReactNode;
  disabled?: boolean;
  expanded: boolean;
  icon: string | null;
  /** 图标底色，默认用主题的图标徽章色。 */
  iconBackground?: string;
  iconFallback?: KuraItemIconName;
  name: string;
  onToggle: () => void;
};

/**
 * 可展开分组的标题行：箭头、图标、名称与小字，点整行展开 / 收起。
 * 分类管理的大分类、商家管理的商家分类共用。
 */
export function ExpandableGroupHeader({
  actions,
  caption,
  disabled = false,
  expanded,
  icon,
  iconBackground = "var(--user-theme-icon-badge-bg)",
  iconFallback,
  name,
  onToggle,
}: ExpandableGroupHeaderProps) {
  return (
    <Stack direction="row" sx={rowSx}>
      <ButtonBase
        aria-expanded={expanded}
        aria-label={expandableGroupText.toggleLabel(name, expanded)}
        data-group-toggle=""
        disableRipple
        disabled={disabled}
        onClick={onToggle}
        sx={toggleSx}
        type="button"
      >
        <KeyboardArrowRightRoundedIcon
          aria-hidden="true"
          sx={arrowSx(expanded)}
        />
        <ItemIconBadge
          background={iconBackground}
          data-testid="group-header-icon"
          fallback={iconFallback}
          icon={icon}
        />
        <Box sx={{ flex: 1, minWidth: 0, pl: { xs: 0.75, sm: 0.25 } }}>
          <Typography
            noWrap
            sx={{
              fontSize: { xs: 16, sm: 17 },
              fontWeight: 800,
              lineHeight: 1.4,
            }}
          >
            {name}
          </Typography>
          {caption}
        </Box>
      </ButtonBase>
      {actions}
    </Stack>
  );
}

const arrowSize = 24;
const arrowMarginX = 0.5;
const toggleGap = { xs: 0.5, sm: 1 } as const;

const contentInsetPx = {
  xs: arrowSize + (arrowMarginX * 2 + toggleGap.xs) * 8,
  sm: arrowSize + (arrowMarginX * 2 + toggleGap.sm) * 8,
} as const;

/**
 * 展开内容的左缩进：箭头宽度 + 左右外边距 + 间隔，让下面的内容与分组图标左边对齐。
 */
export const expandableGroupContentInset = {
  xs: `${contentInsetPx.xs}px`,
  sm: `${contentInsetPx.sm}px`,
} as const;

/**
 * 展开内容里不跳转的整行按钮：按下颜色向左越过缩进、向右越过卡片内边距，
 * 盖满卡片的这一行（内容位置不变）。
 */
export const expandableGroupContentRowBleedSx = {
  ml: {
    xs: `-${contentInsetPx.xs + dataItemCardPadding.xs * 8}px`,
    sm: `-${contentInsetPx.sm + dataItemCardPadding.sm * 8}px`,
  },
  pl: {
    xs: `${contentInsetPx.xs + dataItemCardPadding.xs * 8}px`,
    sm: `${contentInsetPx.sm + dataItemCardPadding.sm * 8}px`,
  },
  mr: { xs: -dataItemCardPadding.xs, sm: -dataItemCardPadding.sm },
  pr: dataItemCardPadding,
} as const;

/**
 * 按下 / 悬停的颜色盖满整张卡片的这一行（左右贴到卡片边缘，含右侧操作区），
 * 不只框住文字部分。行放在 `DataItemCard`（左右内边距 `dataItemCardPadding`）里使用。
 */
const rowSx = {
  alignItems: "center",
  ...dataItemCardRowBleedSx,
  ...rowPressWithinSx("> [data-group-toggle]"),
} as const;

const toggleSx = {
  alignItems: "center",
  color: "text.primary",
  display: "flex",
  flex: 1,
  gap: toggleGap,
  justifyContent: "flex-start",
  minHeight: 60,
  minWidth: 0,
  py: 0.75,
  textAlign: "left",
} as const;

/**
 * 圆角方块底色里的 KuraNote 图标。分组标题（38px）与分组里的分类行（36px）共用。
 */
export function ItemIconBadge({
  background = "var(--user-theme-icon-badge-bg)",
  "data-testid": testId,
  fallback,
  icon,
  size = 38,
}: {
  background?: string;
  "data-testid"?: string;
  fallback?: KuraItemIconName;
  icon: string | null;
  size?: 36 | 38;
}) {
  return (
    <Box
      aria-hidden="true"
      data-testid={testId}
      sx={{
        alignItems: "center",
        bgcolor: background,
        borderRadius: `${designTokens.radius.sm}px`,
        display: "flex",
        flexShrink: 0,
        fontSize: size === 38 ? "1.35rem" : "1.25rem",
        height: size,
        justifyContent: "center",
        width: size,
      }}
    >
      <KuraItemIcon fallback={fallback} name={icon} />
    </Box>
  );
}

// 箭头随展开状态旋转，时长与折叠动画一致。
function arrowSx(expanded: boolean) {
  return {
    color: "text.secondary",
    flexShrink: 0,
    fontSize: arrowSize,
    mx: arrowMarginX,
    transform: expanded ? "rotate(90deg)" : "rotate(0deg)",
    transition: `transform ${designTokens.motion.collapse}ms ease`,
    ".Mui-disabled &": { color: "text.disabled" },
    "@media (prefers-reduced-motion: reduce)": { transition: "none" },
  } as const;
}
