"use client";

import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { KuraItemIcon } from "atoms/icons";
import { translate } from "i18n/translate";
import { PickerSearchField } from "molecules/transactions/PickerSearchField/PickerSearchField";
import { ListRowButton } from "molecules/ui/ListRowButton";
import type { Category, CategoryTreeItem } from "types/categories";

import {
  buildCategoryMergeChoices,
  type CategoryMergeOption,
} from "./categoryMergeOptions";
import { SearchNoResults } from "molecules/ui/SearchNoResults";

type CategoryMergePickListProps = {
  categories: readonly CategoryTreeItem[];
  onSelect: (option: CategoryMergeOption) => void;
  recordCounts: Readonly<Record<string, number>>;
  source: Category;
};

/** 「与哪个小分类合并」：名称相近的排最前，其余按大分类分组，显示笔数。 */
export function CategoryMergePickList({
  categories,
  onSelect,
  recordCounts,
  source,
}: CategoryMergePickListProps) {
  const [keyword, setKeyword] = useState("");
  const { groups, similar } = buildCategoryMergeChoices(
    categories,
    source,
    keyword,
  );
  const sections = [
    ...(similar.length > 0
      ? [
          {
            id: "similar",
            options: similar,
            showParentName: true,
            title: translate("category.merge.similar"),
          },
        ]
      : []),
    ...groups.map((group) => ({
      id: group.parentId,
      options: group.options,
      showParentName: false,
      title: group.parentName,
    })),
  ];

  return (
    <Stack spacing={1.5}>
      <PickerSearchField
        onChange={setKeyword}
        placeholder={translate("category.merge.searchPlaceholder")}
        value={keyword}
      />
      {sections.length === 0 ? (
        keyword.trim() ? (
          <SearchNoResults />
        ) : (
          <Typography color="textSecondary" sx={{ py: 2 }} variant="body2">
            {translate("category.merge.optionsEmpty")}
          </Typography>
        )
      ) : (
        sections.map((section) => (
          <Stack
            aria-label={section.title}
            component="section"
            key={section.id}
            spacing={0.5}
          >
            <Typography
              color="textSecondary"
              component="h3"
              sx={{ fontWeight: 700, pt: 0.5 }}
              variant="caption"
            >
              {section.title}
            </Typography>
            {section.options.map((option) => (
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
                      section.showParentName ? option.parentName : "",
                      translate("category.merge.recordCount", {
                        count: String(recordCounts[option.category.id] ?? 0),
                      }),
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
