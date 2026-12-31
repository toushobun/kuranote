"use client";

import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import IconButton from "@mui/material/IconButton";

import {
  categoryPageMessages,
  categorySystemMessages,
} from "config/categoryMessages";
import { spendingDetailMessages } from "config/spendingDetailMessages";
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
  /** 分类详情页（#1528）的网址；点整行进入。 */
  detailHref: string;
  /** 传入时右侧显示拖动排序把手。 */
  handleProps?: SortableHandleProps;
  onEdit: (category: Category) => void;
};

/**
 * 分类管理里的一行小分类：图标、名称，点整行进分类详情（#1528），
 * 能编辑时右侧铅笔打开编辑，再右边拖动排序。与商家管理的商家行共用 ManagedListRow。
 */
export function CategoryRow({
  canManageCategories,
  caption,
  category,
  detailHref,
  handleProps,
  onEdit,
}: CategoryRowProps) {
  const isSystem = Boolean(category.system_key);
  return (
    <ManagedListRow
      actionLabel={spendingDetailMessages.statisticsLabel(category.name)}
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
      href={detailHref}
      // 多选删除（#1327）只能选普通小分类。
      selectable={
        canManageCategories && !isSystem && category.parent_id !== null
      }
      title={category.name}
      trailing={
        canManageCategories && !isSystem ? (
          <IconButton
            aria-label={categoryPageMessages.editLabel(category.name)}
            onClick={() => onEdit(category)}
            size="small"
            sx={editButtonSx}
          >
            <EditOutlinedIcon fontSize="small" />
          </IconButton>
        ) : undefined
      }
    />
  );
}

const editButtonSx = { color: "var(--user-theme-secondary-text)" };
