"use client";

import type { WebsiteIconStateAction } from "types/actions";
import { useState } from "react";

import { useWebsiteIconFetch } from "molecules/ui/EntityAvatarEditor/useWebsiteIconFetch";

import type { AccountHolderSelection } from "molecules/accounts/accountHolderSelection";
import type {
  Account,
  AccountHolderOption,
  AccountPlaceholderHolderOption,
  AccountType,
} from "types/accounts";

import {
  getAccountBalanceAdjustment,
  getAccountEditHolderDefaults,
  isAccountFormDirty,
  isSameBalanceText,
  type AccountFormValues,
} from "./accountEditValues";

/**
 * 新增 / 编辑账户表单的输入状态。
 * 传入 account 时为编辑：以当前值为初始值，余额为目标余额。
 */
export function useAccountForm({
  account,
  defaultCurrency,
  holderOptions,
  placeholderHolderOptions,
  fetchIconAction,
}: {
  account: Account | null;
  fetchIconAction?: WebsiteIconStateAction;
  defaultCurrency: string;
  holderOptions: AccountHolderOption[];
  placeholderHolderOptions: AccountPlaceholderHolderOption[];
}) {
  const editHolders = account
    ? getAccountEditHolderDefaults({
        account,
        holderOptions,
        placeholderHolderOptions,
      })
    : null;
  const placeholderOptions =
    editHolders?.placeholderOptions ?? placeholderHolderOptions;
  const preservedHolderOptions = editHolders?.preservedHolderOptions ?? [];
  const [websiteUrl, setWebsiteUrl] = useState(account?.website_url ?? "");
  const [iconUrl, setIconUrl] = useState(account?.icon_url ?? "");
  const [iconTouched, setIconTouched] = useState(false);
  const icon = useWebsiteIconFetch({
    fetchIconAction,
    iconUrl,
    onIconUrlChange: (nextIconUrl) => {
      if (nextIconUrl !== iconUrl) setIconTouched(true);
      setIconUrl(nextIconUrl);
    },
    onWebsiteUrlChange: setWebsiteUrl,
    websiteUrl,
  });

  const [name, setName] = useState(account?.name ?? "");
  const [type, setType] = useState<AccountType | null>(account?.type ?? null);
  const [currency, setCurrency] = useState(
    account?.currency ?? defaultCurrency,
  );
  const currentBalanceText = account ? String(account.current_balance) : "0";
  const [balance, setBalance] = useState(currentBalanceText);
  const [balanceAdjustmentNote, setBalanceAdjustmentNote] = useState("");
  const [cardLastDigits, setCardLastDigits] = useState<string[]>(
    account?.card_last_digits ?? [],
  );
  const [holderSelection, setHolderSelection] =
    useState<AccountHolderSelection>(editHolders?.selection ?? null);
  const [isDisabled, setIsDisabled] = useState(account?.is_disabled ?? false);
  const [initialValues] = useState<AccountFormValues>(() => ({
    balance,
    cardLastDigits,
    currency,
    holderSelection,
    isDisabled,
    name,
    type,
  }));
  // 页面停留期间账户余额被外部改变（例如刷新后收到新的 props）时，以最新余额为基准：
  // 用户没改过余额就跟着更新，避免拿旧余额算出差值、误提交余额调整；改过的目标余额保留。
  const [balanceBaseline, setBalanceBaseline] = useState(currentBalanceText);
  if (currentBalanceText !== balanceBaseline) {
    setBalanceBaseline(currentBalanceText);
    if (isSameBalanceText(balanceBaseline, balance)) {
      setBalance(currentBalanceText);
      setBalanceAdjustmentNote("");
    }
  }

  return {
    websiteUrl,
    iconUrl,
    icon,
    changeWebsiteUrl: (value: string) => {
      setWebsiteUrl(value);
      setIconTouched(true);
      icon.clearWebsiteIcon();
    },
    balance,
    balanceAdjustment: account
      ? getAccountBalanceAdjustment(balance, account.current_balance)
      : null,
    balanceAdjustmentNote,
    cardLastDigits,
    currency,
    holderSelection,
    isDirty:
      iconTouched ||
      isAccountFormDirty(
        { ...initialValues, balance: balanceBaseline },
        {
          balance,
          cardLastDigits,
          currency,
          holderSelection,
          isDisabled,
          name,
          type,
        },
      ),
    isDisabled,
    name,
    placeholderOptions,
    preservedHolderOptions,
    setBalance,
    setBalanceAdjustmentNote,
    setCardLastDigits,
    setCurrency,
    setHolderSelection,
    setIsDisabled,
    setName,
    setType,
    type,
  };
}
