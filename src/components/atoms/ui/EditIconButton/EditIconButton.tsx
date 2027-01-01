"use client";

import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import IconButton from "@mui/material/IconButton";
import type { SxProps, Theme } from "@mui/material/styles";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";

import { useNavigationPress } from "atoms/ui/NavigationFeedbackLink/useNavigationPress";
import {
  isPlainLeftClick,
  useNavigationTransitionClick,
} from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { rowPressColors } from "theme/actionHoverSx";
import { designTokens } from "theme/theme";
import { touchTargetSx } from "theme/touchTarget";

const { pressRelease } = designTokens.motion.navigationPush;

type EditIconButtonProps = {
  "aria-label": string;
  /** 进编辑页：新页从右推入，按下的圆底留到换页。 */
  href?: string;
  /** 默认描边铅笔；分类等原来用实心铅笔的地方传入。 */
  icon?: ReactNode;
  /** 在当前页里打开编辑框。 */
  onClick?: () => void;
  /** 进编辑页时替换当前历史（同 Link 的 replace）。 */
  replace?: boolean;
  size?: "small" | "medium";
  sx?: SxProps<Theme>;
};

/**
 * 全站共用的编辑铅笔：按下时铅笔后面出现圆形的暖棕底（与整行按下同色），
 * 带 href 时编辑页从右推入（#1444 的推入规则）。
 */
export function EditIconButton({
  href,
  icon,
  onClick,
  replace = false,
  size,
  sx,
  ...props
}: EditIconButtonProps) {
  const { pressed, hold, release, handlers } = useNavigationPress();
  const push = useNavigationTransitionClick(href ?? "", "forward", replace);
  const content = icon ?? (
    <EditOutlinedIcon fontSize={size === "small" ? "small" : undefined} />
  );
  const common = {
    ...handlers,
    "aria-label": props["aria-label"],
    "data-edit-pressed": pressed ? "true" : undefined,
    disableRipple: true,
    size,
    sx: [editIconButtonSx, ...(Array.isArray(sx) ? sx : [sx])],
  };

  if (href) {
    return (
      <IconButton
        {...common}
        component={Link}
        href={href}
        replace={replace}
        onClick={(event: MouseEvent) => {
          // 未保存守卫等拦下点击时不跳转，恢复原样。
          if (!isPlainLeftClick(event)) return release();
          hold();
          push(event);
        }}
      >
        {content}
      </IconButton>
    );
  }
  return (
    <IconButton {...common} onClick={onClick} type="button">
      {content}
    </IconButton>
  );
}

export const editIconButtonSx = {
  ...touchTargetSx,
  WebkitTapHighlightColor: "transparent",
  isolation: "isolate",
  "&::before": {
    backgroundColor: rowPressColors.pressed,
    borderRadius: "50%",
    content: '""',
    // 可点范围比圆底大：圆底只画在图标周围。
    inset: 4,
    opacity: 0,
    pointerEvents: "none",
    position: "absolute",
    transition: `opacity ${pressRelease}ms ease-out`,
    zIndex: -1,
    "@media (prefers-reduced-motion: reduce)": { transition: "none" },
  },
  "@media (hover: hover)": {
    "&:hover": { backgroundColor: "transparent" },
    "&:hover::before": {
      opacity: designTokens.opacity.rowHover / designTokens.opacity.rowPressed,
    },
  },
  '&[data-edit-pressed="true"]::before': { opacity: 1, transition: "none" },
} as const;
