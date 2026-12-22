"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import IconButton from "@mui/material/IconButton";
import Link from "next/link";

import { useNavigationTransitionClick } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";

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
      onClick={pushBack}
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
