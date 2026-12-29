"use client";

import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { KuraItemIcon } from "atoms/icons";
import { PickerSearchField } from "molecules/transactions/PickerSearchField/PickerSearchField";
import { PickerGridCell } from "molecules/transactions/SectionGridPicker/PickerGridCell";
import {
  SectionGridPicker,
  type PickerSection,
} from "molecules/transactions/SectionGridPicker/SectionGridPicker";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { AccountStep } from "organisms/transactions/AccountStep/AccountStep";
import { MerchantStep } from "organisms/transactions/MerchantStep/MerchantStep";
import { matchesCategorySearch } from "organisms/transactions/TransactionItemPickerDrawer/TransactionCategorySearch";
import { usePickerColumns } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import { stackedBottomSheetZIndex } from "theme/zIndex";
import type {
  TransactionCategoryOption,
  TransactionFilterOptions,
  TransactionFilters,
} from "types/transactions";

import { transactionFilterMessages as m } from "../transactionFilterConfig";
import { SearchNoResults } from "molecules/ui/SearchNoResults";

type CategorySelection = Pick<
  TransactionFilters,
  "categoryId" | "parentCategoryId"
>;

/** 筛选抽屉上层的选择抽屉（#1310）：选中即关闭，回到筛选抽屉。 */
function FilterPickerDrawer({
  children,
  onClose,
  open,
  title,
}: {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  title: string;
}) {
  return (
    <BottomEditorDrawer
      closeLabel={m.closePicker(title)}
      height="84dvh"
      onClose={onClose}
      open={open}
      title={title}
      zIndex={stackedBottomSheetZIndex}
    >
      {children}
    </BottomEditorDrawer>
  );
}

/** 选分类：与记账添加明细一样左大分类、右网格，每个大分类第一格选整个大分类。 */
export function TransactionFilterCategoryPicker({
  categories,
  onClose,
  onSelect,
  open,
  selection,
}: {
  categories: TransactionCategoryOption[];
  onClose: () => void;
  onSelect: (selection: CategorySelection) => void;
  open: boolean;
  selection: CategorySelection;
}) {
  return (
    <FilterPickerDrawer
      onClose={onClose}
      open={open}
      title={m.categoryPickerTitle}
    >
      <CategoryPickerContent
        categories={categories}
        onSelect={onSelect}
        selection={selection}
      />
    </FilterPickerDrawer>
  );
}

function CategoryPickerContent({
  categories,
  onSelect,
  selection,
}: {
  categories: TransactionCategoryOption[];
  onSelect: (selection: CategorySelection) => void;
  selection: CategorySelection;
}) {
  const [keyword, setKeyword] = useState("");
  const { columns } = usePickerColumns("category");
  const parents = categories.filter((category) => category.parentId === null);
  const selectedId = selection.categoryId ?? selection.parentCategoryId;
  const parentOfSelected = categories.find(
    (category) => category.id === selectedId,
  );

  function cell(category: TransactionCategoryOption, label = category.name) {
    return (
      <PickerGridCell
        key={category.id}
        columns={columns}
        icon={<KuraItemIcon name={category.iconName} />}
        label={label}
        selected={category.id === selectedId}
        onClick={() =>
          onSelect(
            category.parentId === null
              ? { parentCategoryId: category.id }
              : { categoryId: category.id },
          )
        }
      />
    );
  }

  const searching = keyword.trim() !== "";
  const matched = categories.filter(
    (category) =>
      matchesCategorySearch(category.name, keyword) ||
      (category.parentName !== null &&
        matchesCategorySearch(category.parentName, keyword)),
  );
  const sections: PickerSection[] = searching
    ? [
        {
          key: "search",
          label: m.categorySearchResult(matched.length),
          title: m.categorySearchResult(matched.length),
          content: matched.map((category) =>
            cell(
              category,
              category.parentId === null
                ? m.allParentCategory(category.name)
                : category.name,
            ),
          ),
        },
      ]
    : parents.map((parent) => ({
        key: parent.id,
        label: parent.name,
        title: parent.name,
        content: [
          cell(parent, m.allParentCategory(parent.name)),
          ...categories
            .filter((category) => category.parentId === parent.id)
            .map((category) => cell(category)),
        ],
      }));

  return (
    <Stack spacing={1.5} sx={{ height: "100%", minHeight: 0 }}>
      <PickerSearchField
        onChange={setKeyword}
        placeholder={m.categorySearchPlaceholder}
        value={keyword}
      />
      {(searching ? matched : parents).length === 0 ? (
        searching ? (
          <SearchNoResults />
        ) : (
          <Typography sx={{ py: 6, textAlign: "center" }}>
            {m.noCategories}
          </Typography>
        )
      ) : (
        <SectionGridPicker
          key={searching ? "search" : "sections"}
          columns={columns}
          hideSidebar={searching}
          initialSectionKey={parentOfSelected?.parentId ?? parentOfSelected?.id}
          sections={sections}
        />
      )}
    </Stack>
  );
}

/** 选商家：直接复用记账的选商家画面（含搜索、别名、常用商家）。 */
export function TransactionFilterMerchantPicker({
  filterOptions,
  onClose,
  onSelect,
  open,
  selectedMerchantId,
}: {
  filterOptions: TransactionFilterOptions;
  onClose: () => void;
  onSelect: (merchantId: string) => void;
  open: boolean;
  selectedMerchantId?: string;
}) {
  const { columns, frequentCount } = usePickerColumns("merchant");
  return (
    <FilterPickerDrawer
      onClose={onClose}
      open={open}
      title={m.merchantPickerTitle}
    >
      <MerchantStep
        columns={columns}
        frequentCount={frequentCount}
        frequentMerchants={filterOptions.frequentMerchants}
        merchantTags={filterOptions.merchantTags}
        merchants={filterOptions.merchants}
        selectedMerchantId={selectedMerchantId}
        onSelect={(merchant) => onSelect(merchant.id)}
      />
    </FilterPickerDrawer>
  );
}

/** 选账户：复用记账的账户列表。 */
export function TransactionFilterAccountPicker({
  accounts,
  onClose,
  onSelect,
  open,
  selectedAccountId,
}: {
  accounts: TransactionFilterOptions["accounts"];
  onClose: () => void;
  onSelect: (accountId: string) => void;
  open: boolean;
  selectedAccountId?: string;
}) {
  const { columns } = usePickerColumns("account");
  return (
    <FilterPickerDrawer
      onClose={onClose}
      open={open}
      title={m.accountPickerTitle}
    >
      <AccountStep
        accounts={accounts}
        columns={columns}
        selectedAccount={accounts.find(
          (account) => account.id === selectedAccountId,
        )}
        onSelect={(account) => onSelect(account.id)}
      />
    </FilterPickerDrawer>
  );
}
