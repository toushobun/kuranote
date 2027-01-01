"use client";

import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import { useMemo, useState } from "react";

import { CreateButton } from "atoms/ui/CreateButton";
import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";
import { accountsListHref, listViewParams, routePaths } from "config/paths";
import { useReturnScrollRestore } from "lib/navigation/useReturnScrollRestore";
import { useUrlQueryParam } from "lib/navigation/useUrlQueryParam";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { AccountList } from "organisms/accounts/AccountList/AccountList";
import { AccountSummaryCard } from "organisms/accounts/AccountSummaryCard/AccountSummaryCard";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import {
  SettingsPageLayout,
  settingsPageActionButtonSx,
} from "templates/layout/SettingsPageLayout";
import { useClearQueryParam } from "templates/useClearQueryParam";
import {
  accountTypeOptions,
  type Account,
  type AccountType,
} from "types/accounts";

export type AccountSaveResult = "archived" | "created" | "updated";

type AccountsTemplateProps = {
  accounts: Account[];
  baseCurrency: string;
  canManageAccounts?: boolean;
  saveResult?: AccountSaveResult | null;
};

type AccountTypeFilter = AccountType | "all";

const allAccountTypes = "all";

// 网址参数来自用户，不认识的值当作「全部」。
function parseAccountTypeFilter(value: string): AccountTypeFilter {
  return accountTypeOptions.some((option) => option.value === value)
    ? (value as AccountType)
    : allAccountTypes;
}

export function AccountsTemplate({
  accounts,
  baseCurrency,
  canManageAccounts = true,
  saveResult = null,
}: AccountsTemplateProps) {
  // 类型筛选写进网址：点进账户再返回时保持刚才的筛选。
  const [typeParam, setTypeParam] = useUrlQueryParam(
    listViewParams.type,
    allAccountTypes,
  );
  const selectedType = parseAccountTypeFilter(typeParam);
  const listHref = accountsListHref(
    selectedType === allAccountTypes ? null : selectedType,
  );
  const [initialListHref] = useState(listHref);
  useReturnScrollRestore(initialListHref, listHref);
  const [activeSaveResult, setActiveSaveResult] = useState(saveResult);
  const [isSaveSuccessOpen, setIsSaveSuccessOpen] = useState(
    saveResult !== null,
  );
  const [previousSaveResult, setPreviousSaveResult] = useState(saveResult);
  const clearResultParam = useClearQueryParam("result");

  if (saveResult !== previousSaveResult) {
    setPreviousSaveResult(saveResult);

    if (saveResult !== null) {
      setActiveSaveResult(saveResult);
      setIsSaveSuccessOpen(true);
    }
  }

  const filteredAccounts = useMemo(() => {
    if (selectedType === "all") {
      return accounts;
    }

    return accounts.filter((account) => account.type === selectedType);
  }, [accounts, selectedType]);
  const isFilteredEmpty =
    selectedType !== "all" && filteredAccounts.length === 0;
  const saveSuccessDialogText =
    accountSaveSuccessDialogTextByResult[activeSaveResult ?? "updated"];

  function closeSaveSuccessDialog() {
    setIsSaveSuccessOpen(false);

    clearResultParam();
  }

  return (
    <SettingsPageLayout
      stickyHeader
      action={canManageAccounts ? <AccountCreateButton /> : null}
      back={{
        href: routePaths.settings,
        label: translate("account.page.backToSettings"),
      }}
      title={translate("account.page.title")}
    >
      <Stack spacing={1.35}>
        <AccountSummaryCard accounts={accounts} baseCurrency={baseCurrency} />

        <AccountTypeFilterRow onChange={setTypeParam} value={selectedType} />

        <AccountList
          accounts={filteredAccounts}
          returnTo={listHref === routePaths.accounts ? undefined : listHref}
          emptyDescription={
            isFilteredEmpty
              ? translate("accountUi.Accounts.emptyFilteredDescription")
              : canManageAccounts
                ? undefined
                : translate("accountUi.Accounts.emptyDescription")
          }
          emptyTitle={
            isFilteredEmpty
              ? translate("accountUi.Accounts.emptyFilteredTitle")
              : undefined
          }
        />
      </Stack>

      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        description={saveSuccessDialogText.description}
        onClose={closeSaveSuccessDialog}
        open={isSaveSuccessOpen}
        title={saveSuccessDialogText.title}
      />
    </SettingsPageLayout>
  );
}

/** 账户管理页右上角的「新增账户」；加载画面里也直接显示。 */
export function AccountCreateButton() {
  return (
    <CreateButton
      href={routePaths.accountsNew}
      size="small"
      sx={settingsPageActionButtonSx}
    >
      {translate("account.page.create")}
    </CreateButton>
  );
}

/** 账户类型筛选：「全部」+ 各账户类型；加载画面里显示「全部」选中的同一排。 */
export function AccountTypeFilterRow({
  onChange,
  value,
}: {
  onChange?: (value: AccountTypeFilter) => void;
  value: AccountTypeFilter;
}) {
  return (
    <Stack direction="row" spacing={0.7} sx={filterRowSx}>
      <AccountTypeFilterChip
        label={translate("account.page.allTypes")}
        selected={value === "all"}
        onClick={() => onChange?.("all")}
      />
      {accountTypeOptions
        .filter((option) => option.value !== "other")
        .map((option) => (
          <AccountTypeFilterChip
            key={option.value}
            label={option.label}
            selected={value === option.value}
            onClick={() => onChange?.(option.value)}
          />
        ))}
    </Stack>
  );
}

function AccountTypeFilterChip({
  label,
  onClick,
  selected,
}: {
  label: string;
  onClick: () => void;
  selected: boolean;
}) {
  return (
    <Chip
      clickable
      color={selected ? "warning" : "default"}
      label={label}
      onClick={onClick}
      sx={[
        { fontWeight: 800 },
        selected ? selectedAccountTypeChipSx : accountTypeChipSx,
      ]}
      variant={selected ? "filled" : "outlined"}
    />
  );
}

const accountTypeChipSx = {
  "@media (hover: hover)": {
    "&&.MuiChip-clickable:hover": { bgcolor: "action.hover" },
  },
  "@media (hover: none)": {
    "&&.MuiChip-clickable": { bgcolor: "transparent" },
  },
};

const selectedAccountTypeChipSx = {
  "@media (hover: hover)": {
    "&&.MuiChip-clickable:hover": { bgcolor: "warning.main" },
  },
  "@media (hover: none)": {
    "&&.MuiChip-clickable": { bgcolor: "warning.main" },
  },
};

const filterRowSx = {
  flexWrap: "nowrap",
  mx: -0.5,
  overflowX: "auto",
  px: 0.5,
  scrollbarWidth: "none",
  "&::-webkit-scrollbar": {
    display: "none",
  },
};

const accountSaveSuccessDialogTextByResult: Record<
  AccountSaveResult,
  { description?: string; title: string }
> = {
  archived: translatedMessages({
    description: "accountUi.Accounts.deletedDescription",
    title: "accountUi.Accounts.deletedTitle",
  }),
  created: translatedMessages({
    title: "accountUi.Accounts.createdTitle",
  }),
  updated: translatedMessages({
    title: "accountUi.Accounts.savedTitle",
  }),
};
