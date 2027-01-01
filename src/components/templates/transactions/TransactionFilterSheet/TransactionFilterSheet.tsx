"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { KuraItemIcon } from "atoms/icons";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import { translate } from "i18n/translate";
import { pickerDrawerDoneButtonSx } from "molecules/transactions/PickerDrawerHeader/pickerDrawerStyles";
import { TransactionDateTimePicker } from "molecules/transactions/TransactionDateTimePicker";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { SegmentTabs } from "molecules/ui/SegmentTabs";
import { designTokens } from "theme/theme";
import { userThemeCardBorderSx } from "theme/userThemeCardSx";
import { appZIndex } from "theme/zIndex";
import type {
  TransactionFilterOptions,
  TransactionFilterRecordType,
  TransactionFilters,
  TransactionGroupBy,
} from "types/transactions";

import { TransactionFilterChip } from "../TransactionFilterChip";
import {
  TransactionFilterAccountPicker,
  TransactionFilterCategoryPicker,
  TransactionFilterMerchantPicker,
} from "./TransactionFilterPickers";
import {
  datePresetOptions,
  getHolderFilterLabel,
  getMemberFilterLabel,
  otherGroupOptions,
  recordTypeOptions,
  specialStatusFilterOptions,
  timeGroupOptions,
  transactionFilterMessages as m,
} from "../transactionFilterConfig";
import {
  detectDatePreset,
  getDatePresetRange,
} from "../transactionFilterDates";
import {
  findCategoryOption,
  formatCategoryLabel,
} from "../transactionFilterUtils";

type FilterPicker = "account" | "category" | "merchant";

type TransactionFilterSheetProps = {
  draftFilters: TransactionFilters;
  draftGroupBy: TransactionGroupBy;
  errorMessage?: string | null;
  filterOptions: TransactionFilterOptions;
  isPending: boolean;
  onApply: () => void;
  onChangeFilters: (filters: TransactionFilters) => void;
  onChangeGroupBy: (groupBy: TransactionGroupBy) => void;
  onClose: () => void;
  onReset: () => void;
  open: boolean;
};

/** 明细筛选抽屉（#1310）：分类 / 商家 / 账户在上层选择抽屉里选，其余直接点标签。 */
export function TransactionFilterSheet(props: TransactionFilterSheetProps) {
  const { draftFilters, filterOptions, onChangeFilters, onClose, open } = props;
  const [picker, setPicker] = useState<FilterPicker | null>(null);
  const closePicker = () => setPicker(null);
  const change = (patch: Partial<TransactionFilters>) => {
    onChangeFilters({ ...draftFilters, ...patch });
    closePicker();
  };

  return (
    <>
      <BottomEditorDrawer
        closeLabel={m.close}
        footer={
          <Stack direction="row" spacing={1.2}>
            <Button
              fullWidth
              onClick={props.onReset}
              sx={resetButtonSx}
              variant="outlined"
            >
              {m.reset}
            </Button>
            <PrimaryActionButton
              fullWidth
              onClick={props.onApply}
              pending={props.isPending}
              pendingLabel={translate("actionPending.apply")}
              sx={pickerDrawerDoneButtonSx}
            >
              {m.apply}
            </PrimaryActionButton>
          </Stack>
        }
        height="88dvh"
        onClose={() => {
          closePicker();
          onClose();
        }}
        open={open}
        title={m.title}
        zIndex={appZIndex.bottomSheet}
      >
        <FilterSheetContent {...props} onOpenPicker={setPicker} />
      </BottomEditorDrawer>
      <TransactionFilterCategoryPicker
        categories={filterCategoriesFor(filterOptions, draftFilters.recordType)}
        onClose={closePicker}
        onSelect={(selection) =>
          change({
            categoryId: selection.categoryId,
            parentCategoryId: selection.parentCategoryId,
          })
        }
        open={open && picker === "category"}
        selection={draftFilters}
      />
      <TransactionFilterMerchantPicker
        filterOptions={filterOptions}
        onClose={closePicker}
        onSelect={(merchantId) => change({ merchantId })}
        open={open && picker === "merchant"}
        selectedMerchantId={draftFilters.merchantId}
      />
      <TransactionFilterAccountPicker
        accounts={filterOptions.accounts}
        onClose={closePicker}
        onSelect={(accountId) => change({ accountId })}
        open={open && picker === "account"}
        selectedAccountId={draftFilters.accountId}
      />
    </>
  );
}

function FilterSheetContent({
  draftFilters,
  draftGroupBy,
  errorMessage = null,
  filterOptions,
  onChangeFilters,
  onChangeGroupBy,
  onOpenPicker,
}: TransactionFilterSheetProps & {
  onOpenPicker: (picker: FilterPicker) => void;
}) {
  // 抽屉每次打开时按当前日期范围决定是否展开「自定义」日期。
  const [customDateOpen, setCustomDateOpen] = useState(
    () => detectDatePreset(draftFilters) === "custom",
  );
  const change = (patch: Partial<TransactionFilters>) =>
    onChangeFilters({ ...draftFilters, ...patch });
  const datePreset = customDateOpen ? "custom" : detectDatePreset(draftFilters);
  const category = findCategoryOption(filterOptions, draftFilters);
  const merchant = filterOptions.merchants.find(
    (item) => item.id === draftFilters.merchantId,
  );
  const account = filterOptions.accounts.find(
    (item) => item.id === draftFilters.accountId,
  );
  const specialStatusEnabled =
    filterOptions.transactionItemSpecialStatusEnabled ?? false;

  function changeRecordType(recordType: TransactionFilterRecordType) {
    // 换成收入 / 支出时，去掉另一方向的分类，避免筛不出任何记录。
    const keepsCategory =
      !category ||
      filterCategoriesFor(filterOptions, recordType).includes(category);
    change({
      recordType,
      ...(keepsCategory
        ? {}
        : { categoryId: undefined, parentCategoryId: undefined }),
    });
  }

  return (
    <Stack spacing={2.4} sx={{ pt: 0.5 }}>
      <SegmentTabs
        ariaLabel={m.type}
        items={recordTypeOptions}
        onChange={(value) =>
          changeRecordType(value as TransactionFilterRecordType)
        }
        value={draftFilters.recordType}
      />

      <FilterSection title={m.date}>
        <FilterChipRow
          label={m.date}
          options={datePresetOptions}
          isSelected={(value) => value === datePreset}
          onSelect={(value) => {
            if (value === "custom") {
              setCustomDateOpen(true);
              return;
            }
            setCustomDateOpen(false);
            change(getDatePresetRange(value));
          }}
        />
        {customDateOpen ? (
          <Stack direction="row" spacing={1.2} sx={{ pt: 0.6 }}>
            <TransactionDateTimePicker
              date={draftFilters.dateFrom ?? ""}
              fieldLabel={m.dateFrom}
              openPickerLabel={m.dateFromPicker}
              showTime={false}
              onDateChange={(dateFrom) => change({ dateFrom })}
            />
            <TransactionDateTimePicker
              date={draftFilters.dateTo ?? ""}
              fieldLabel={m.dateTo}
              openPickerLabel={m.dateToPicker}
              showTime={false}
              onDateChange={(dateTo) => change({ dateTo })}
            />
          </Stack>
        ) : null}
      </FilterSection>

      <Box sx={rowCardSx}>
        <FilterPickRow
          icon={
            merchant ? (
              <EntityAvatar
                iconUrl={merchant.icon_url}
                kind="merchant"
                name={merchant.name}
                size={22}
                toneKey={merchant.id}
              />
            ) : null
          }
          label={m.merchant}
          onClear={() => change({ merchantId: undefined })}
          onOpen={() => onOpenPicker("merchant")}
          value={merchant?.name}
        />
        <FilterPickRow
          icon={category ? <KuraItemIcon name={category.iconName} /> : null}
          label={m.category}
          onClear={() =>
            change({ categoryId: undefined, parentCategoryId: undefined })
          }
          onOpen={() => onOpenPicker("category")}
          value={category ? formatCategoryLabel(category) : undefined}
        />
        <FilterPickRow
          icon={
            account ? (
              <EntityAvatar
                iconUrl={account.icon_url}
                kind="account"
                name={account.name}
                size={22}
                toneKey={account.id}
              />
            ) : null
          }
          label={m.account}
          onClear={() => change({ accountId: undefined })}
          onOpen={() => onOpenPicker("account")}
          value={account?.name}
        />
      </Box>

      <FilterSection title={getHolderFilterLabel()}>
        <FilterChipRow
          label={getHolderFilterLabel()}
          options={withAllOption(filterOptions.holders)}
          isSelected={(value) => value === (draftFilters.holderId ?? "")}
          onSelect={(value) => change({ holderId: value || undefined })}
        />
      </FilterSection>

      {filterOptions.members.length > 1 ? (
        <FilterSection title={getMemberFilterLabel()}>
          <FilterChipRow
            label={getMemberFilterLabel()}
            options={withAllOption(filterOptions.members)}
            isSelected={(value) => value === (draftFilters.memberId ?? "")}
            onSelect={(value) => change({ memberId: value || undefined })}
          />
        </FilterSection>
      ) : null}

      {specialStatusEnabled ? (
        <FilterSection title={m.specialStatus}>
          <FilterChipRow
            label={m.specialStatus}
            options={specialStatusFilterOptions}
            isSelected={(value) =>
              draftFilters.specialStatuses?.includes(value) ?? false
            }
            onSelect={(value) => {
              const current = draftFilters.specialStatuses ?? [];
              const next = current.includes(value)
                ? current.filter((status) => status !== value)
                : [...current, value];
              change({ specialStatuses: next.length ? next : undefined });
            }}
          />
        </FilterSection>
      ) : null}

      <FilterSection title={m.group}>
        <FilterChipRow
          label={m.group}
          options={[
            ...timeGroupOptions,
            ...otherGroupOptions.filter(
              (option) =>
                option.value !== "specialStatus" || specialStatusEnabled,
            ),
          ]}
          isSelected={(value) => value === draftGroupBy}
          onSelect={onChangeGroupBy}
        />
      </FilterSection>

      {errorMessage ? (
        <Typography color="error" role="alert" sx={errorMessageSx}>
          {errorMessage}
        </Typography>
      ) : null}
    </Stack>
  );
}

/** 选分类时只列出与收支类型一致的分类；全部 / 转账时列出所有分类。 */
function filterCategoriesFor(
  filterOptions: TransactionFilterOptions,
  recordType: TransactionFilterRecordType,
) {
  if (recordType !== "expense" && recordType !== "income") {
    return filterOptions.categories;
  }
  return filterOptions.categories.filter(
    (category) => category.type === recordType,
  );
}

function withAllOption(options: { id: string; name: string }[]) {
  return [
    { label: m.allLabel, value: "" },
    ...options.map((option) => ({ label: option.name, value: option.id })),
  ];
}

function FilterSection({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <Stack spacing={1}>
      <Typography sx={sectionTitleSx}>{title}</Typography>
      {children}
    </Stack>
  );
}

function FilterChipRow<T extends string>({
  isSelected,
  label,
  onSelect,
  options,
}: {
  isSelected: (value: T) => boolean;
  label: string;
  onSelect: (value: T) => void;
  options: readonly { label: string; value: T }[];
}) {
  return (
    <Stack
      aria-label={label}
      direction="row"
      role="group"
      sx={{ flexWrap: "wrap", gap: 0.9 }}
    >
      {options.map((option) => (
        <TransactionFilterChip
          key={option.value}
          label={option.label}
          selected={isSelected(option.value)}
          onClick={() => onSelect(option.value)}
        />
      ))}
    </Stack>
  );
}

function FilterPickRow({
  icon,
  label,
  onClear,
  onOpen,
  value,
}: {
  icon: ReactNode;
  label: string;
  onClear: () => void;
  onOpen: () => void;
  value?: string;
}) {
  return (
    <Stack direction="row" sx={{ alignItems: "center", pr: value ? 0.6 : 0 }}>
      <ButtonBase
        aria-label={m.pickRow(label, value ?? m.allLabel)}
        onClick={onOpen}
        sx={pickRowButtonSx}
      >
        <Typography component="span" sx={pickRowLabelSx}>
          {label}
        </Typography>
        <Stack direction="row" spacing={0.8} sx={pickRowValueSx}>
          {value ? (
            <>
              {icon}
              <Typography component="span" noWrap sx={pickRowSelectedSx}>
                {value}
              </Typography>
            </>
          ) : (
            <>
              <Typography component="span" sx={pickRowPlaceholderSx}>
                {m.allLabel}
              </Typography>
              <ChevronRightRoundedIcon sx={{ color: "text.secondary" }} />
            </>
          )}
        </Stack>
      </ButtonBase>
      {value ? (
        <IconButton
          aria-label={m.clearValue(label)}
          onClick={onClear}
          size="small"
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      ) : null}
    </Stack>
  );
}

const sectionTitleSx = {
  color: "var(--user-theme-section-text)",
  fontSize: 14,
  fontWeight: 900,
};

const errorMessageSx = {
  fontSize: 12,
  fontWeight: 800,
};

const rowCardSx = {
  ...userThemeCardBorderSx,
  borderRadius: `${designTokens.radius.md}px`,
  overflow: "hidden",
  "& > * + *": { borderTop: "1px solid", borderColor: "divider" },
};

const pickRowButtonSx = {
  alignItems: "center",
  flex: 1,
  gap: 1,
  justifyContent: "flex-start",
  minHeight: 52,
  minWidth: 0,
  px: 1.6,
  textAlign: "left",
};

const pickRowLabelSx = {
  flexShrink: 0,
  fontSize: 14,
  fontWeight: 800,
};

const pickRowValueSx = {
  alignItems: "center",
  flex: 1,
  justifyContent: "flex-end",
  minWidth: 0,
};

const pickRowSelectedSx = {
  color: "var(--user-theme-action-bg)",
  fontSize: 14,
  fontWeight: 800,
};

const pickRowPlaceholderSx = {
  color: "text.secondary",
  fontSize: 14,
};

const resetButtonSx = {
  borderColor: "var(--user-theme-card-border)",
  borderRadius: `${designTokens.radius.md}px`,
  color: "text.primary",
  fontWeight: 900,
  minHeight: 48,
};
