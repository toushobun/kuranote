"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { routePaths, transactionsNewEntryHref } from "config/paths";
import { getTransactionReturnTo } from "lib/navigation/transactionReturnTo";
import type { TransactionEntryMethod } from "types/transactions";
import { useMerchantEntrySuggestions } from "./useMerchantEntrySuggestions";

export function useNewTransactionStepFlow({
  initialMethod,
  ledgerId,
  onClose,
  syncMethodUrl = true,
}: {
  initialMethod: TransactionEntryMethod;
  ledgerId: string;
  /** 不传时关闭回到点进来的页面（网址的 returnTo，#1373），没有时回明细页。 */
  onClose?: () => void;
  /** 叠在其他页面上打开时（定期记账设置内容，#1350）不改地址。 */
  syncMethodUrl?: boolean;
}) {
  const router = useRouter();
  const returnTo = getTransactionReturnTo(useSearchParams()?.get("returnTo"));
  const [method, setMethod] = useState(initialMethod);
  const { suggestions, suggestionsMerchantId, selectSuggestionMerchant } =
    useMerchantEntrySuggestions({ ledgerId });
  const [presetsOpen, setPresetsOpen] = useState(false);
  // 切换方式只在浏览器端换内容（#1050）：不重新请求页面，地址同步为当前方式，
  // 刷新后仍停在这个方式；替换当前历史记录，返回键直接离开记一笔。
  function changeMethod(next: TransactionEntryMethod) {
    setMethod(next);
    if (!syncMethodUrl) return;
    window.history.replaceState(
      window.history.state,
      "",
      transactionsNewEntryHref({ method: next, returnTo }),
    );
  }

  return {
    method,
    suggestions,
    suggestionsMerchantId,
    presetsOpen,
    closePresets: () => setPresetsOpen(false),
    onPresetsAdded: () => {
      setPresetsOpen(false);
      router.refresh();
    },
    onClose:
      onClose ?? (() => router.push(returnTo ?? routePaths.transactions)),
    onMethodChange: changeMethod,
    flowHandlers: {
      onMerchantSelect: selectSuggestionMerchant,
      onAccountSelect: () => {},
      onAddPresets: () => setPresetsOpen(true),
    },
  };
}
