"use client";
import { useLayoutEffect, useRef } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { AccountTypeIcon } from "atoms/accounts/AccountTypeIcon/AccountTypeIcon";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import {
  defaultPickerColumns,
  defaultRecommendedAccountCount,
} from "internal/user";
import {
  PickerGridCell,
  pickerGridMetrics,
} from "molecules/transactions/SectionGridPicker/PickerGridCell";
import { SectionGridPicker } from "molecules/transactions/SectionGridPicker/SectionGridPicker";
import { EmptyState } from "molecules/ui/EmptyState";
import { ThemedIllustration } from "molecules/ui/ThemedIllustration/ThemedIllustration";
import { translate } from "i18n/translate";
import { accountColorTextSx } from "theme/accountColorTextSx";
import { accountTypeOptions } from "types/accounts";
import type { TransactionAccountOption } from "types/transactions";
import type { AccountStepProps } from "./AccountStep.types";

const recommendedSectionKey = "recommended";

/** 打开新增账户层，新增成功后直接选中该账户；没有新增入口时返回 undefined。 */
function useAddAccountAndSelect({
  onAddAccount,
  onSelect,
}: Pick<AccountStepProps, "onAddAccount" | "onSelect">) {
  const selectRef = useRef(onSelect);
  useLayoutEffect(() => {
    selectRef.current = onSelect;
  });
  return onAddAccount
    ? () =>
        onAddAccount(async (account) => {
          selectRef.current(account);
          return true;
        })
    : undefined;
}

/**
 * 收支账户选择（#943）：与选商家相同的左栏 + 网格（左栏为推荐与各账户类型）。
 * 格子只写账户名，按持有人个性色显示（持有人、币种不另写）。
 */
export function AccountStep(props: AccountStepProps) {
  const columns = props.columns ?? defaultPickerColumns;
  const addAccount = useAddAccountAndSelect(props);

  if (props.accounts.length === 0) {
    return (
      <EmptyState
        title={translate("transactionStepFlow.flow.noAccounts")}
        illustration={
          <ThemedIllustration
            alt=""
            assetPath="/assets/kura-account-form/account_illustration"
            sx={{ width: 180, maxWidth: "100%" }}
          />
        }
        action={
          props.onAddAccount && (
            <Button variant="contained" onClick={addAccount}>
              {translate("transactionStepFlow.flow.addAccount")}
            </Button>
          )
        }
      />
    );
  }

  const recommended = (props.recommendedAccountIds ?? [])
    .flatMap((id) => props.accounts.filter((account) => account.id === id))
    .slice(0, props.recommendedCount ?? defaultRecommendedAccountCount);
  const typeSections = accountTypeOptions
    .map((option) => ({
      ...option,
      accounts: props.accounts.filter(
        (account) => (account.type ?? "other") === option.value,
      ),
    }))
    .filter((section) => section.accounts.length > 0);
  const selectedType = props.selectedAccount
    ? (props.accounts.find(
        (account) => account.id === props.selectedAccount?.id,
      )?.type ?? "other")
    : undefined;

  function accountCell(account: TransactionAccountOption, prefix?: string) {
    const radioLabel = `${account.name} ${account.currency}`;
    return (
      <PickerGridCell
        key={account.id}
        columns={columns}
        label={account.name}
        labelSx={accountColorTextSx(account.color) ?? undefined}
        radioLabel={prefix ? `${prefix} ${radioLabel}` : radioLabel}
        icon={
          <EntityAvatar
            kind="account"
            iconUrl={account.icon_url}
            toneKey={account.id}
            name={account.name}
            size={pickerGridMetrics(columns).icon}
          />
        }
        selected={props.selectedAccount?.id === account.id}
        onClick={() => props.onSelect(account)}
      />
    );
  }

  return (
    <Box
      role="radiogroup"
      aria-label={translate("transactionStepFlow.flow.accounts")}
      sx={{ display: "flex", flex: 1, height: "100%", minHeight: 0 }}
    >
      <SectionGridPicker
        columns={columns}
        initialSectionKey={selectedType}
        sections={[
          ...(recommended.length > 0
            ? [
                {
                  key: recommendedSectionKey,
                  label: translate("transactionStepFlow.flow.recommended"),
                  title: translate("transactionStepFlow.flow.recommended"),
                  content: recommended.map((account) =>
                    accountCell(
                      account,
                      translate("transactionStepFlow.flow.recommended"),
                    ),
                  ),
                },
              ]
            : []),
          ...typeSections.map((section) => ({
            key: section.value,
            label: section.label,
            title: (
              <Box
                component="span"
                sx={{ alignItems: "center", display: "inline-flex", gap: 0.75 }}
              >
                <AccountTypeIcon type={section.value} />
                {section.label}
              </Box>
            ),
            content: section.accounts.map((account) => accountCell(account)),
          })),
        ]}
      />
    </Box>
  );
}
