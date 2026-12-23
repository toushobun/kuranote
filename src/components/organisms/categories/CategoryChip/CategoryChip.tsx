"use client";

import EditRoundedIcon from "@mui/icons-material/EditRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { Theme } from "@mui/material/styles";

import { SelectionMark } from "atoms/ui/SelectionMark/SelectionMark";
import { categorySystemMessages } from "config/categoryMessages";
import { useLongPress } from "lib/react/useLongPress";
import {
  useListSelectionActive,
  useSelectableItem,
} from "organisms/listSelection/useListSelection";
import type { SortableHandleProps } from "molecules/ui/SortableList/SortableItem";
import { SortableDragHandle } from "molecules/ui/SortableList/SortableDragHandle/SortableDragHandle";
import { designTokens } from "theme/theme";
import type { Category } from "types/categories";
import { KuraItemIcon } from "atoms/icons";

type CategoryItemActionsProps = {
  canManageCategories: boolean;
  category: Category;
  handleProps: SortableHandleProps;
  onEdit: (category: Category) => void;
};

export function CategoryItemActions({
  canManageCategories,
  category,
  handleProps,
  onEdit,
}: CategoryItemActionsProps) {
  // 多选删除时先藏起编辑与拖动（#1327）。
  const selecting = useListSelectionActive();
  if (!canManageCategories || selecting) return null;

  const displayName = category.name;

  return (
    <>
      {!category.system_key ? (
        <Tooltip title={`编辑${displayName}`}>
          <IconButton
            aria-label={`编辑${displayName}`}
            onClick={() => onEdit(category)}
            size="small"
            type="button"
          >
            <EditRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ) : null}
      <SortableDragHandle name={displayName} handleProps={handleProps} />
    </>
  );
}

type CategoryChipProps = CategoryItemActionsProps;

export function CategoryChip({
  canManageCategories,
  category,
  handleProps,
  onEdit,
}: CategoryChipProps) {
  const displayName = category.name;
  // 多选删除（#1327）只能选普通小分类。
  const selectable = useSelectableItem(
    category.id,
    canManageCategories && !category.system_key && category.parent_id !== null,
  );
  const longPress = useLongPress(selectable?.enter);
  const label = (
    <>
      <Typography aria-hidden="true" component="span" sx={{ lineHeight: 1 }}>
        <KuraItemIcon name={category.icon_name} />
      </Typography>
      <Typography noWrap sx={{ fontWeight: 700, minWidth: 0 }} variant="body2">
        {displayName}
      </Typography>
    </>
  );

  if (selectable?.active) {
    return (
      <ButtonBase
        aria-checked={selectable.selected}
        data-category-chip-id={category.id}
        disableRipple
        onClick={selectable.toggle}
        role="checkbox"
        sx={[
          categoryChipSx,
          { pr: 0.5 },
          selectable.selected && { borderColor: "primary.main" },
        ]}
      >
        {label}
        <SelectionMark checked={selectable.selected} />
      </ButtonBase>
    );
  }

  return (
    <Box
      {...longPress.handlers}
      data-category-chip-id={category.id}
      onClickCapture={(event) => {
        // 长按进入多选后松手的那次点击不打开编辑。
        if (longPress.consumeClick()) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      sx={[
        categoryChipSx,
        { pr: 0.25 },
        Boolean(selectable) && {
          userSelect: "none",
          WebkitTouchCallout: "none",
        },
      ]}
    >
      {label}
      {category.system_key ? (
        <Typography
          component="span"
          sx={{ color: "text.secondary", px: 0.5 }}
          variant="caption"
        >
          {categorySystemMessages.badge}
        </Typography>
      ) : null}
      <CategoryItemActions
        canManageCategories={canManageCategories}
        category={category}
        handleProps={handleProps}
        onEdit={onEdit}
      />
    </Box>
  );
}

const categoryChipSx = {
  alignItems: "center",
  bgcolor: "background.paper",
  border: 1,
  borderColor: "divider",
  borderRadius: `${designTokens.radius.full}px`,
  display: "inline-flex",
  gap: 0.5,
  maxWidth: "100%",
  minHeight: (theme: Theme) => theme.spacing(4),
  pl: 1.25,
  py: 0,
} as const;
