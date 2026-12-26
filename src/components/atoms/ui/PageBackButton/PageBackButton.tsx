"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import IconButton from "@mui/material/IconButton";
import Link from "next/link";
import { routePaths } from "config/paths";
import { useNavigationReturnClick } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { isEmbeddedPage, requestEmbeddedPageClose } from "utils/embeddedPage";

type PageBackButtonProps = {
  "aria-label": string;
  href: string;
};

/**
 * 设置页与记账页共用的无框返回链接：按进来的原路退回——推入进来的向右退出，
 * 从新增按钮圆形展开进来的缩回那个按钮（#1383）。
 */
export function PageBackButton({
  "aria-label": label,
  href,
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
      sx={{
        color: "text.secondary",
        height: 40,
        justifySelf: "start",
        width: 40,
        "@media (hover: hover)": {
          "&:hover": { bgcolor: "action.hover" },
        },
      }}
    >
      <ArrowBackRoundedIcon />
    </IconButton>
  );
}
