"use client";

import Stack from "@mui/material/Stack";
import { useState } from "react";

import {
  categoryPageMessages,
  categorySearchMessages,
} from "config/categoryMessages";
import { transactionFlowLabels } from "config/transactionMessages";
import { useScrollTopOnChange } from "lib/navigation/useScrollTopOnChange";
import { FlowTypeTabs } from "molecules/transactions/FlowTypeTabs/FlowTypeTabs";
import { ListSearchField } from "molecules/ui/ListSearchField/ListSearchField";
import { ListSelectionEnterButton } from "organisms/listSelection/ListSelectionEnterButton";
import type { TransactionType } from "types/transactions";

/** 分类管理顶部的支出/收入与搜索词。顶部一排固定在页面上，状态放在页面层。 */
export function useCategoryListFilters() {
  const [selectedType, setSelectedType] = useState<TransactionType>("expense");
  const [searchQuery, setSearchQuery] = useState("");
  // 往下滚过之后再搜索 / 切换支出收入，结果从顶部看起，不被固定的顶部一排挡住。
  useScrollTopOnChange(`${selectedType}\n${searchQuery}`);
  return { searchQuery, selectedType, setSearchQuery, setSelectedType };
}

export type CategoryListFilters = ReturnType<typeof useCategoryListFilters>;

/** 分类管理顶部固定的一排：支出/收入切换 + 搜索框（右边「选择」进入多选）。 */
export function CategoryListToolbar({
  filters,
  onEnterSelection,
}: {
  filters: CategoryListFilters;
  /** 传入时搜索框右边显示「选择」（#1327）。 */
  onEnterSelection?: () => void;
}) {
  const searchPlaceholder = categorySearchMessages.placeholder(
    transactionFlowLabels[filters.selectedType],
  );
  return (
    <Stack spacing={{ xs: 2, sm: 2.5 }}>
      <FlowTypeTabs
        ariaLabel={categoryPageMessages.typeTabsLabel}
        onChange={filters.setSelectedType}
        value={filters.selectedType}
      />
      <ListSearchField
        ariaLabel={searchPlaceholder}
        onChange={filters.setSearchQuery}
        placeholder={searchPlaceholder}
        trailing={
          onEnterSelection ? (
            <ListSelectionEnterButton onClick={onEnterSelection} />
          ) : null
        }
        value={filters.searchQuery}
      />
    </Stack>
  );
}
