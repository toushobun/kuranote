"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Link from "next/link";

import type { MouseEvent } from "react";

import { useNavigationTransitionClick } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { pageHeaderRoundButtonSx } from "theme/pageHeaderSx";
import { designTokens } from "theme/theme";

import {
  ActionButton,
  type ActionButtonProps,
} from "./ActionButton/ActionButton";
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

type CreateIconButtonProps = {
  /** 读屏与长按时读出的按钮名称，如「新增商家」。 */
  label: string;
  pending?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
} & ({ href: string } | { href?: undefined; type?: "button" | "submit" });

/**
 * 页面顶栏右侧的「新增」：白色圆形按钮里一个加号（#269）。
 * 打开新增页面时同样从按钮中心圆形展开（#1383）。
 */
export function CreateIconButton(props: CreateIconButtonProps) {
  if (typeof props.href === "string")
    return <CreateIconLinkButton {...props} href={props.href} />;
  const { label, onClick, pending, type = "button" } = props;
  return (
    <ActionButton
      aria-label={label}
      color="inherit"
      onClick={onClick}
      pending={pending}
      sx={createIconButtonSx}
      type={type}
    >
      <AddRoundedIcon />
    </ActionButton>
  );
}

function CreateIconLinkButton({
  href,
  label,
  onClick,
  pending,
}: CreateIconButtonProps & { href: string }) {
  const reveal = useNavigationTransitionClick(href, "expand");
  return (
    <ActionButton
      aria-label={label}
      color="inherit"
      component={Link}
      href={href}
      onClick={(event: MouseEvent<HTMLElement>) => {
        onClick?.(event);
        reveal(event);
      }}
      pending={pending}
      sx={createIconButtonSx}
    >
      <AddRoundedIcon />
    </ActionButton>
  );
}

const createIconButtonSx = {
  ...pageHeaderRoundButtonSx,
  color: "primary.main",
} as const;
