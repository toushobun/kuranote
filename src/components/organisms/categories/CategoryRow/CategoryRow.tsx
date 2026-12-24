"use client";

import type { SxProps, Theme } from "@mui/material/styles";

import {
  categoryPageMessages,
  categorySystemMessages,
} from "config/categoryMessages";
import { ItemIconBadge } from "molecules/ui/ExpandableGroupHeader/ExpandableGroupHeader";
import type { SortableHandleProps } from "molecules/ui/SortableList/SortableItem";
import { ManagedListRow } from "organisms/listSelection/ManagedListRow/ManagedListRow";
import { transactionFlowColors } from "theme/transactionColors";
import type { Category } from "types/categories";

type CategoryRowProps = {
  canManageCategories: boolean;
  /** 名称下方的小字（搜索结果里的所属大分类）。 */
  caption?: string;
  category: Category;
  /** 传入时右侧显示拖动排序把手。 */
  handleProps?: SortableHandleProps;
  onEdit: (category: Category) => void;
  sx?: SxProps<Theme>;
};

/**
 * 分类管理里的一行小分类：图标、名称，点整行打开编辑，右侧拖动排序。
 * 与商家管理的商家行共用 ManagedListRow。
 */
export function CategoryRow({
  canManageCategories,
  caption,
  category,
  handleProps,
  onEdit,
  sx,
}: CategoryRowProps) {
  const isSystem = Boolean(category.system_key);
  return (
    <ManagedListRow
      actionLabel={categoryPageMessages.editLabel(category.name)}
      caption={
        isSystem
          ? [caption, categorySystemMessages.badge].filter(Boolean).join(" · ")
          : caption
      }
      handleProps={canManageCategories ? handleProps : undefined}
      id={category.id}
      leading={
        <ItemIconBadge
          background={transactionFlowColors[category.type].background}
          icon={category.icon_name}
          size={36}
        />
      }
      onClick={
        canManageCategories && !isSystem ? () => onEdit(category) : undefined
      }
      // 多选删除（#1327）只能选普通小分类。
      selectable={
        canManageCategories && !isSystem && category.parent_id !== null
      }
      sx={sx}
      title={category.name}
    />
  );
}
