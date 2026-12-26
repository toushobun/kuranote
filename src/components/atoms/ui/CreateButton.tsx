"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Link from "next/link";

import { useNavigationTransitionClick } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { designTokens } from "theme/theme";

import type { ActionButtonProps } from "./ActionButton/ActionButton";
import { PrimaryActionButton } from "./PrimaryActionButton/PrimaryActionButton";

type CreateButtonCommonProps = "href" | "startIcon" | "variant";

export type CreateButtonProps =
  | (Omit<ActionButtonProps, CreateButtonCommonProps> & { href?: undefined })
  | (Omit<
      ActionButtonProps<typeof Link>,
      CreateButtonCommonProps | "component"
    > & {
      href: string;
    });

export function CreateButton(props: CreateButtonProps) {
  if (typeof props.href === "string") return <CreateLinkButton {...props} />;

  const { sx, ...buttonProps } = props;

  return (
    <PrimaryActionButton
      {...buttonProps}
      startIcon={<AddRoundedIcon />}
      sx={[createButtonBaseSx, ...(Array.isArray(sx) ? sx : [sx])]}
    />
  );
}

/** 打开新增页面的按钮：新页面从按钮中心圆形展开（#1383）。 */
function CreateLinkButton({
  href,
  onClick,
  sx,
  ...linkProps
}: Extract<CreateButtonProps, { href: string }>) {
  const reveal = useNavigationTransitionClick(href, "expand");
  return (
    <PrimaryActionButton
      {...linkProps}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        reveal(event);
      }}
      startIcon={<AddRoundedIcon />}
      sx={[createButtonBaseSx, ...(Array.isArray(sx) ? sx : [sx])]}
    />
  );
}

const createButtonBaseSx = {
  borderRadius: `${designTokens.radius.md}px`,
  fontWeight: 700,
  minHeight: 40,
} as const;
