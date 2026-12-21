"use client";

import Box from "@mui/material/Box";

import { KuraItemIcon } from "atoms/icons";
import { IconBadge } from "atoms/ui/IconBadge";
import { categoryMergeMessages } from "config/categoryMessages";
import { MergeConfirmLayout } from "molecules/ui/MergeConfirmLayout/MergeConfirmLayout";
import type { Category } from "types/categories";

export type CategoryMergeSide = {
  category: Category;
  parentName: string;
  recordCount: number;
};

type CategoryMergeConfirmProps = {
  /** 合并后保留的小分类 id（名称、图标、所在大分类一起保留）。 */
  keepId: string;
  onKeepChange: (id: string) => void;
  source: CategoryMergeSide;
  target: CategoryMergeSide;
};

function toConfirmSide(side: CategoryMergeSide) {
  return {
    avatar: (
      <IconBadge size="lg" sx={{ fontSize: "1.6rem" }}>
        <KuraItemIcon name={side.category.icon_name} />
      </IconBadge>
    ),
    caption: categoryMergeMessages.sideCaption(
      side.parentName,
      side.recordCount,
    ),
    name: side.category.name,
  };
}

function KeepOptionLabel({ side }: { side: CategoryMergeSide }) {
  return (
    <Box
      component="span"
      sx={{ alignItems: "center", display: "inline-flex", gap: 0.75 }}
    >
      <KuraItemIcon name={side.category.icon_name} />
      {categoryMergeMessages.keepOption(side.category.name, side.parentName)}
    </Box>
  );
}

/** 确认合并小分类：选保留哪一方，并说明合并会怎么处理。 */
export function CategoryMergeConfirm({
  keepId,
  onKeepChange,
  source,
  target,
}: CategoryMergeConfirmProps) {
  const [keep, remove] =
    keepId === source.category.id ? [source, target] : [target, source];

  return (
    <MergeConfirmLayout
      choiceTitle={categoryMergeMessages.keepTitle}
      choices={[target, source].map((side) => ({
        label: <KeepOptionLabel side={side} />,
        value: side.category.id,
      }))}
      notes={[
        categoryMergeMessages.recordsMoved(
          remove.category.name,
          keep.category.name,
          remove.recordCount,
          remove.recordCount + keep.recordCount,
        ),
        categoryMergeMessages.keepDetails,
        categoryMergeMessages.deletedRecords,
        categoryMergeMessages.irreversible,
      ]}
      onChoiceChange={onKeepChange}
      source={toConfirmSide(source)}
      target={toConfirmSide(target)}
      value={keepId}
    />
  );
}
