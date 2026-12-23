"use client";

import ButtonBase from "@mui/material/ButtonBase";
import type { SxProps, Theme } from "@mui/material/styles";
import type { ReactNode } from "react";

import { SelectionMark } from "atoms/ui/SelectionMark/SelectionMark";

/** 多选时的一行（#1327）：左边勾选圈，点整行切换选中。 */
export function SelectableRow({
  children,
  onToggle,
  selected,
  sx,
}: {
  children: ReactNode;
  onToggle: () => void;
  selected: boolean;
  sx?: SxProps<Theme>;
}) {
  return (
    <ButtonBase
      aria-checked={selected}
      disableRipple
      onClick={onToggle}
      role="checkbox"
      sx={[
        // 调用方的行样式（高度、分隔线等）在前，勾选行的横向排版在后。
        ...(Array.isArray(sx) ? sx : [sx]),
        {
          alignItems: "center",
          display: "flex",
          gap: 1,
          justifyContent: "flex-start",
          pl: 0.5,
          textAlign: "left",
          WebkitTapHighlightColor: "transparent",
          width: "100%",
        },
      ]}
    >
      <SelectionMark checked={selected} />
      {children}
    </ButtonBase>
  );
}
