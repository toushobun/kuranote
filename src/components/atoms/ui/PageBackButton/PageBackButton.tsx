"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import IconButton from "@mui/material/IconButton";
import Link from "next/link";
import { routePaths } from "config/paths";
import { useNavigationTransitionClick } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { isEmbeddedPage, requestEmbeddedPageClose } from "utils/embeddedPage";

type PageBackButtonProps = {
  "aria-label": string;
  href: string;
};

/** 设置页与记账页共用的无框返回链接；返回上一层时页面向右退出（与列表项推入相反）。 */
export function PageBackButton({
  "aria-label": label,
  href,
}: PageBackButtonProps) {
  const pushBack = useNavigationTransitionClick(href, "back");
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
