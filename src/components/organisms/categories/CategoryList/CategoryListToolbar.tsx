"use client";

import Stack from "@mui/material/Stack";

import {
  categoryPageMessages,
  categorySearchMessages,
} from "config/categoryMessages";
import { categoriesListHref, listViewParams } from "config/paths";
import { transactionFlowLabels } from "config/transactionMessages";
import { useScrollTopOnChange } from "lib/navigation/useScrollTopOnChange";
import { useUrlQueryParam } from "lib/navigation/useUrlQueryParam";
import { FlowTypeTabs } from "molecules/transactions/FlowTypeTabs/FlowTypeTabs";
import { ListSearchField } from "molecules/ui/ListSearchField/ListSearchField";
import { ListSelectionEnterButton } from "organisms/listSelection/ListSelectionEnterButton";
import type { TransactionType } from "types/transactions";

const defaultCategoryType: TransactionType = "expense";

/**
 * 分类管理顶部的支出/收入与搜索词。顶部一排固定在页面上，状态放在页面层。
 * 写进网址：点进分类详情（#1528）再返回时保持刚才的切换与搜索。
 */
export function useCategoryListFilters() {
  const [typeParam, setSelectedType] = useUrlQueryParam(
    listViewParams.type,
    defaultCategoryType,
  );
  // 网址参数来自用户，不认识的值当作支出。
  const selectedType: TransactionType =
    typeParam === "income" ? "income" : defaultCategoryType;
  const [searchQuery, setSearchQuery] = useUrlQueryParam(listViewParams.query);
  // 往下滚过之后再搜索 / 切换支出收入，结果从顶部看起，不被固定的顶部一排挡住。
  useScrollTopOnChange(`${selectedType}\n${searchQuery}`);
  return { searchQuery, selectedType, setSearchQuery, setSelectedType };
}

export type CategoryListFilters = ReturnType<typeof useCategoryListFilters>;

/** 带着当前切换 / 搜索词的分类管理网址（分类详情页「返回」回到这里）。 */
export function getCategoryListHref({
  searchQuery,
  selectedType,
}: Pick<CategoryListFilters, "searchQuery" | "selectedType">) {
  return categoriesListHref(
    selectedType === defaultCategoryType ? null : selectedType,
    searchQuery,
  );
}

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
