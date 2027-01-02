"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import IconButton from "@mui/material/IconButton";
import Link from "next/link";
import { routePaths } from "config/paths";
import { pageHeaderRoundButtonSx } from "theme/pageHeaderSx";
import { useNavigationReturnClick } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { isEmbeddedPage, requestEmbeddedPageClose } from "utils/embeddedPage";

type PageBackButtonProps = {
  "aria-label": string;
  href: string;
  /** round：页面顶栏的白色圆形按钮（默认）；plain：新增 / 编辑记账页顶栏的无框箭头。 */
  variant?: "plain" | "round";
};

/**
 * 设置页与记账页共用的返回链接：按进来的原路退回——推入进来的向右退出，
 * 从新增按钮圆形展开进来的缩回那个按钮（#1383）。
 */
export function PageBackButton({
  "aria-label": label,
  href,
  variant = "round",
}: PageBackButtonProps) {
  const pushBack = useNavigationReturnClick(href);
  return (
    <IconButton
      aria-label={label}
      component={Link}
      href={href}
      onClick={(event) => {
        // 管理页叠在记账页上时，回「我的」的返回键改为关闭叠层、回到记账。
        if (href === routePaths.settings && isEmbeddedPage()) {
          event.preventDefault();
          requestEmbeddedPageClose();
          return;
        }
        pushBack(event);
      }}
      sx={[
        { justifySelf: "start" },
        variant === "round" ? pageHeaderRoundButtonSx : plainBackButtonSx,
      ]}
    >
      {variant === "round" ? (
        <ChevronLeftRoundedIcon />
      ) : (
        <ArrowBackRoundedIcon />
      )}
    </IconButton>
  );
}

const plainBackButtonSx = {
  color: "text.secondary",
  height: 40,
  width: 40,
  "@media (hover: hover)": {
    "&:hover": { bgcolor: "action.hover" },
  },
} as const;
