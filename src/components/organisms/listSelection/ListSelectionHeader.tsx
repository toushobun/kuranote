"use client";

import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { translate } from "i18n/translate";

import type { ListSelection } from "./useListSelection";

type ListSelectionHeaderProps = {
  selection: ListSelection;
  /** 计数单位，如「笔」「个商家」。 */
  unit: string;
};

/** 多选时代替页面标题的一行：× 退出、已选几项、全选 / 取消全选。 */
export function ListSelectionHeader({
  selection,
  unit,
}: ListSelectionHeaderProps) {
  return (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{ alignItems: "center", minHeight: 40 }}
    >
      <IconButton
        aria-label={translate("listSelection.exit")}
        onClick={selection.exit}
        sx={{ height: 40, ml: -1, width: 40 }}
      >
        <CloseRoundedIcon />
      </IconButton>
      <Typography
        aria-live="polite"
        component="h1"
        sx={{ flex: 1, fontSize: 20, fontWeight: 900, minWidth: 0 }}
      >
        {translate("listSelection.selected", {
          count: String(selection.selectedIds.length),
          unit,
        })}
      </Typography>
      <Button
        onClick={selection.toggleAll}
        sx={{ flexShrink: 0, fontSize: 16, fontWeight: 900 }}
      >
        {selection.allSelected
          ? translate("listSelection.clearAll")
          : translate("listSelection.selectAll")}
      </Button>
    </Stack>
  );
}
