"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { routePaths, transactionsNewEntryHref } from "config/paths";
import { quickRecordButtonOrigin } from "organisms/navigation/bottomNavigationLayout";
import {
  useNavigationEntry,
  useNavigationTransition,
} from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import type { TransactionEntryMethod } from "types/transactions";
import { useMerchantEntrySuggestions } from "./useMerchantEntrySuggestions";
import { useTransactionReturnTo } from "./useTransactionReturnTo";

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
  const startNavigation = useNavigationTransition();
  const navigationEntry = useNavigationEntry();
  const returnTo = useTransactionReturnTo();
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

  // 关闭时按进来的原路退回（#1383）：推入进来的（明细左滑「复制」）向右退出；
  // 其余缩回展开时的按钮，没有记录时缩回底部导航的记账按钮。不能做动画时直接跳转。
  function closeToReturnPage() {
    const href = returnTo ?? routePaths.transactions;
    const entry = navigationEntry();
    const started =
      entry?.direction === "forward"
        ? startNavigation?.(href, "back")
        : startNavigation?.(
            href,
            "collapse",
            entry?.origin ?? quickRecordButtonOrigin(),
            { coverNavigation: true },
          );
    if (started) return;
    router.push(href);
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
    onClose: onClose ?? closeToReturnPage,
    onMethodChange: changeMethod,
    flowHandlers: {
      onMerchantSelect: selectSuggestionMerchant,
      onAccountSelect: () => {},
      onAddPresets: () => setPresetsOpen(true),
    },
  };
}
