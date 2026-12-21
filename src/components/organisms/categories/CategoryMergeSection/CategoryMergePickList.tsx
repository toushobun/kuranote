"use client";

import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { KuraItemIcon } from "atoms/icons";
import { categoryMergeMessages } from "config/categoryMessages";
import { PickerSearchField } from "molecules/transactions/PickerSearchField/PickerSearchField";
import { ListRowButton } from "molecules/ui/ListRowButton";
import type { Category, CategoryTreeItem } from "types/categories";

import {
  buildCategoryMergeGroups,
  type CategoryMergeOption,
} from "./categoryMergeOptions";

type CategoryMergePickListProps = {
  categories: readonly CategoryTreeItem[];
  onSelect: (option: CategoryMergeOption) => void;
  recordCounts: Readonly<Record<string, number>>;
  source: Category;
};

/** 「与哪个小分类合并」：按大分类分组，显示笔数与名称相近提示。 */
export function CategoryMergePickList({
  categories,
  onSelect,
  recordCounts,
  source,
}: CategoryMergePickListProps) {
  const [keyword, setKeyword] = useState("");
  const groups = buildCategoryMergeGroups(categories, source, keyword);

  return (
    <Stack spacing={1.5}>
      <Typography color="textSecondary" variant="body2">
        {categoryMergeMessages.pickDescription(source.name)}
      </Typography>
      <PickerSearchField
        onChange={setKeyword}
        placeholder={categoryMergeMessages.searchPlaceholder}
        value={keyword}
      />
      {groups.length === 0 ? (
        <Typography color="textSecondary" sx={{ py: 2 }} variant="body2">
          {keyword.trim()
            ? categoryMergeMessages.searchEmpty
            : categoryMergeMessages.optionsEmpty}
        </Typography>
      ) : (
        groups.map((group) => (
          <Stack
            aria-label={group.parentName}
            component="section"
            key={group.parentId}
            spacing={0.5}
          >
            <Typography
              color="textSecondary"
              component="h3"
              sx={{ fontWeight: 700, pt: 0.5 }}
              variant="caption"
            >
              {group.parentName}
            </Typography>
            {group.options.map((option) => (
              <ListRowButton
                avatar={<KuraItemIcon name={option.category.icon_name} />}
                avatarSx={{
                  bgcolor: "var(--user-theme-icon-badge-bg)",
                  fontSize: "1.3rem",
                }}
                key={option.category.id}
                onClick={() => onSelect(option)}
                subtitle={
                  <Typography color="textSecondary" variant="caption">
                    {[
                      categoryMergeMessages.recordCount(
                        recordCounts[option.category.id] ?? 0,
                      ),
                      option.similar ? categoryMergeMessages.similar : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Typography>
                }
                title={option.category.name}
              />
            ))}
          </Stack>
        ))
      )}
    </Stack>
  );
}
