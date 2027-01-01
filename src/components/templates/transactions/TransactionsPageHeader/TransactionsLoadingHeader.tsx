"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { routePaths } from "config/paths";
import { openKeyboardBeforeNavigation } from "utils/keyboardProxy";

import { requestFilterOpenAfterLoad } from "./pendingFilterOpen";
import { TransactionsPageHeader } from "./TransactionsPageHeader";

/**
 * 明细页加载骨架里的标题栏：搜索直接进入搜索页；筛选记下请求，页面出来后自动打开。
 * 点了筛选之后按钮保持按下的样子，表示已经收到。
 */
export function TransactionsLoadingHeader() {
  const router = useRouter();
  const [filterRequested, setFilterRequested] = useState(false);

  function openSearchPage() {
    openKeyboardBeforeNavigation();
    router.push(routePaths.transactionsSearch);
  }

  function requestFilter() {
    requestFilterOpenAfterLoad();
    setFilterRequested(true);
  }

  return (
    <TransactionsPageHeader
      filterPressed={filterRequested}
      onFilter={requestFilter}
      onSearch={openSearchPage}
    />
  );
}
