import type { TransactionEntryMethod } from "types/transactions";
import { translate } from "i18n/translate";

export const routePaths = {
  accounts: "/accounts",
  accountsNew: "/accounts/new",
  authCallback: "/auth/callback",
  categories: "/categories",
  dashboard: "/dashboard",
  home: "/",
  ledgers: "/ledgers",
  login: "/login",
  merchants: "/merchants",
  merchantsNew: "/merchants/new",
  recurring: "/recurring",
  recurringNew: "/recurring/new",
  register: "/register",
  repeatEntry: "/repeat",
  settings: "/settings",
  settingsActivity: "/settings/activity",
  settingsApiTokens: "/settings/api-tokens",
  settingsData: "/settings/data",
  settingsDataExport: "/settings/data/export",
  settingsDataImport: "/settings/data/import",
  settingsDataImportSuishouji: "/settings/data/import/suishouji",
  settingsDataImportJobs: "/settings/data/import/jobs",
  settingsPendingUploads: "/settings/pending-uploads",
  settingsPreferences: "/settings/preferences",
  settingsProfile: "/settings/profile",
  settingsTemporaryMemo: "/settings/temporary-memo",
  statistics: "/statistics",
  transactions: "/transactions",
  transactionsNew: "/transactions/new",
  transactionsSearch: "/transactions/search",
} as const;

export type AppRouteKey = keyof typeof routePaths;
export type AppRoutePath = (typeof routePaths)[AppRouteKey];

export const transactionEditPagePath =
  "/transactions/[transactionRecordId]/edit";

export const transactionResultValues = {
  created: "created",
  deleted: "deleted",
  updated: "updated",
} as const;

export const accountResultValues = {
  archived: "archived",
  created: "created",
  updated: "updated",
} as const;

export const merchantResultValues = {
  presetsAdded: "presets-added",
  archived: "archived",
  created: "created",
  merged: "merged",
  updated: "updated",
} as const;

type MerchantResultValue =
  (typeof merchantResultValues)[keyof typeof merchantResultValues];

export const ledgerSettingsResultValues = {
  updated: "updated",
} as const;

export const ledgerSwitchResultValues = {
  switched: "switched",
} as const;

type TransactionResultValue =
  (typeof transactionResultValues)[keyof typeof transactionResultValues];

type AccountResultValue =
  (typeof accountResultValues)[keyof typeof accountResultValues];

export type LedgerSwitchResultValue =
  (typeof ledgerSwitchResultValues)[keyof typeof ledgerSwitchResultValues];

export const bottomNavigationRouteGroups = {
  left: [
    {
      href: routePaths.dashboard,
      get label() {
        return translate("navigation.dashboard");
      },
    },
    {
      href: routePaths.transactions,
      get label() {
        return translate("navigation.transactions");
      },
    },
  ],
  right: [
    {
      href: routePaths.statistics,
      get label() {
        return translate("navigation.statistics");
      },
    },
    {
      href: routePaths.settings,
      get label() {
        return translate("navigation.settings");
      },
    },
  ],
} as const;

export function routeWithQuery(
  path: AppRoutePath,
  params: Record<string, string | null | undefined>,
) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value) {
      searchParams.set(key, value);
    }
  }

  const query = searchParams.toString();
  return query ? `${path}?${query}` : path;
}

export function statisticsMonthHref(month: string) {
  return routeWithQuery(routePaths.statistics, { month });
}

export function transactionsMonthHref(
  month: string,
  result?: TransactionResultValue,
) {
  return routeWithQuery(routePaths.transactions, { month, result });
}

export function transactionsResultHref(result: TransactionResultValue) {
  return routeWithQuery(routePaths.transactions, { result });
}

export function transactionsSearchHref(query: string) {
  return routeWithQuery(routePaths.transactionsSearch, { q: query });
}

export const transactionEntryMethodParam = "method";

/** 待上传页「修改后重新保存」：带着被拒绝的那次保存打开记一笔（#1270）。 */
export const transactionRetryRequestParam = "retryRequest";

/** 记一笔的记账方式入口：从商家记账不带 method。 */
export function transactionsNewEntryHref({
  method,
  retryRequestId,
  returnTo,
}: {
  method: TransactionEntryMethod;
  retryRequestId?: string;
  /** 关闭记一笔后回到的页面（#1373）。 */
  returnTo?: string | null;
}) {
  return routeWithQuery(routePaths.transactionsNew, {
    [transactionEntryMethodParam]: method === "merchant" ? null : method,
    [transactionRetryRequestParam]: retryRequestId,
    returnTo,
  });
}

/** 明细左滑「复制」（#1387）：带着这条记录的内容打开记一笔。 */
export const transactionCopyFromParam = "copyFrom";

export function transactionCopyHref({
  method,
  recordId,
  returnTo,
}: {
  method: TransactionEntryMethod;
  recordId: string;
  returnTo?: string | null;
}) {
  return routeWithQuery(routePaths.transactionsNew, {
    [transactionEntryMethodParam]: method === "merchant" ? null : method,
    [transactionCopyFromParam]: recordId,
    returnTo,
  });
}

// 新增记账流程在浏览器端读取的推荐查询（#948）。
export const transactionEntryApiPaths = {
  merchantEntrySuggestions: (ledgerId: string, merchantId: string) =>
    `/api/transactions/merchant-entry-suggestions?${new URLSearchParams({
      ledgerId,
      merchantId,
    })}`,
  itemNoteCategories: "/api/transactions/item-note-categories",
  receiptAiRecognitions: "/api/transactions/receipt-ai-recognitions",
};

/** 记账后台上传（#1270）。 */
export const queuedTransactionApiPath = "/api/transactions/queued";

/** 记一笔 / 记录页网址与不走队列保存时表单里的「点进来的页面」（#1279、#1373）。 */
export const transactionReturnToField = "returnTo";

export function transactionEditHref(
  transactionRecordId: string,
  returnTo?: string | null,
) {
  const editPath = `${routePaths.transactions}/${encodeURIComponent(
    transactionRecordId,
  )}/edit`;

  if (!returnTo) return editPath;

  const searchParams = new URLSearchParams({
    [transactionReturnToField]: returnTo,
  });
  return `${editPath}?${searchParams.toString()}`;
}

/** 「待上传」页（#1270）；从列表点进来时带上返回目标（#1279）。 */
export function pendingUploadsHref(returnTo?: string | null) {
  return routeWithQuery(routePaths.settingsPendingUploads, { returnTo });
}

export function ledgersResultHref(result: LedgerSwitchResultValue) {
  return routeWithQuery(routePaths.ledgers, { result });
}

/** 后台导入（#1242）的进度页。 */
export function importJobHref(jobId: string) {
  return `${routePaths.settingsDataImportJobs}/${encodeURIComponent(jobId)}`;
}

/** 后台导入的执行入口（Route Handler）；开始导入与打开进度页时调用。 */
export function importJobRunApiPath(jobId: string, ledgerId: string) {
  return `/api/import-jobs/${encodeURIComponent(jobId)}/run?ledgerId=${encodeURIComponent(ledgerId)}`;
}

export function ledgerSettingsHref(ledgerId: string) {
  return `${routePaths.ledgers}/${encodeURIComponent(ledgerId)}/settings`;
}

export function accountsNewHref(returnTo?: string | null) {
  return routeWithQuery(routePaths.accountsNew, { returnTo });
}

export function accountEditHref(accountId: string, returnTo?: string | null) {
  return withReturnTo(
    `${routePaths.accounts}/${encodeURIComponent(accountId)}/edit`,
    returnTo,
  );
}

export function accountsResultHref(result: AccountResultValue) {
  return routeWithQuery(routePaths.accounts, { result });
}

/** 管理列表页写进网址的搜索词 / 筛选（点进下一页再返回时恢复）。 */
export const listViewParams = { query: "q", type: "type" } as const;

/** 商家管理列表（带搜索词）。 */
export function merchantsListHref(query?: string | null) {
  return routeWithQuery(routePaths.merchants, {
    [listViewParams.query]: query?.trim(),
  });
}

/**
 * 保存后回到的网址：带搜索词 / 筛选的列表页（returnTo）时在它后面加上保存结果，
 * 照常显示「已保存」；没有 returnTo 时用 fallback。
 */
export function returnToWithResult(
  returnTo: string | null,
  listPath: AppRoutePath,
  result: string,
  fallback: string,
) {
  if (!returnTo) return fallback;
  const url = new URL(returnTo, "https://kuranote.invalid");
  if (url.pathname !== listPath) return returnTo;
  url.searchParams.set("result", result);
  return `${url.pathname}${url.search}`;
}

/** 账户管理列表（带账户类型筛选）。 */
export function accountsListHref(type?: string | null) {
  return routeWithQuery(routePaths.accounts, { [listViewParams.type]: type });
}

export function merchantsResultHref(
  result: MerchantResultValue,
  count?: number,
) {
  return routeWithQuery(routePaths.merchants, {
    result,
    count: count === undefined ? undefined : String(count),
  });
}

function withReturnTo(href: string, returnTo?: string | null) {
  return returnTo
    ? `${href}?${new URLSearchParams({ returnTo }).toString()}`
    : href;
}

export function merchantEditHref(merchantId: string, returnTo?: string | null) {
  return withReturnTo(
    `${routePaths.merchants}/${encodeURIComponent(merchantId)}/edit`,
    returnTo,
  );
}

/** 商家消费详情页（#1502）；从明细等页面进入时带上返回目标。 */
export function merchantDetailHref(
  merchantId: string,
  returnTo?: string | null,
) {
  return withReturnTo(
    `${routePaths.merchants}/${encodeURIComponent(merchantId)}`,
    returnTo,
  );
}

/** 商家消费详情页的路由模式，用于记录增删改后让各商家详情页重新读取。 */
export const merchantDetailPagePath = `${routePaths.merchants}/[merchantId]`;

/** 分类管理列表（带支出 / 收入与搜索词）。 */
export function categoriesListHref(
  type?: string | null,
  query?: string | null,
) {
  return routeWithQuery(routePaths.categories, {
    [listViewParams.type]: type,
    [listViewParams.query]: query?.trim(),
  });
}

/** 分类管理打开某个分类的编辑弹窗（#1528，从分类详情页的铅笔进入）。 */
export const categoryEditParam = "edit";

export function categoryEditHref(
  categoryId: string,
  type: string,
  returnTo?: string | null,
) {
  return routeWithQuery(routePaths.categories, {
    [categoryEditParam]: categoryId,
    [listViewParams.type]: type,
    returnTo,
  });
}

/** 分类详情页（#1528）：大分类、小分类共用。 */
export function categoryDetailHref(
  categoryId: string,
  returnTo?: string | null,
) {
  return withReturnTo(
    `${routePaths.categories}/${encodeURIComponent(categoryId)}`,
    returnTo,
  );
}

export const categoryDetailPagePath = `${routePaths.categories}/[categoryId]`;

/** 账户详情页（#1528）。 */
export function accountDetailHref(accountId: string, returnTo?: string | null) {
  return withReturnTo(
    `${routePaths.accounts}/${encodeURIComponent(accountId)}`,
    returnTo,
  );
}

export const accountDetailPagePath = `${routePaths.accounts}/[accountId]`;

export function recurringEditHref(recurringEntryId: string) {
  return `${routePaths.recurring}/${recurringEntryId}`;
}

/** 再记一笔（#1542）：选中的商家与参考范围写在网址里，从记一笔回来时保持原样。 */
export function repeatEntryHref({
  merchantId,
  period,
}: {
  merchantId?: string | null;
  period?: string | null;
}) {
  return routeWithQuery(routePaths.repeatEntry, { merchantId, period });
}

// 从定期记账「待记账」打开记一笔（#1350）：带入规则内容与到期日。
export const recurringEntryParam = "recurring";

/** 定期记账保存 / 删除后回到列表，列表显示结果提示。 */
export const recurringDoneParam = "done";
export type RecurringDone = "deleted" | "saved";
export function recurringListDoneHref(done: RecurringDone) {
  return `${routePaths.recurring}?${recurringDoneParam}=${done}`;
}
export const recurringDueDateParam = "due";

export function recurringPendingEntryHref({
  dueDate,
  method,
  recurringEntryId,
  returnTo,
}: {
  dueDate: string;
  method: TransactionEntryMethod;
  recurringEntryId: string;
  /** 关闭或保存记一笔后回到的页面。 */
  returnTo?: string | null;
}) {
  return routeWithQuery(routePaths.transactionsNew, {
    [transactionEntryMethodParam]: method === "merchant" ? null : method,
    [recurringEntryParam]: recurringEntryId,
    [recurringDueDateParam]: dueDate,
    returnTo,
  });
}
