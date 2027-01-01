/**
 * API 令牌（#1402）能用的接口白名单。路径写成 OpenAPI 文档里的完整形式，
 * ledgerFrom 指出请求里哪一处带 ledgerId（必须等于令牌的账本）。
 * 记录开放新增、修改和删除（按 ledgerId 限定在令牌的账本内，删除可在操作记录撤回），
 * 小票照片只开放申请上传与确认（新增记录时用 attachmentIds 认领），
 * 不开放批量删除、账本设置、成员、令牌管理等接口。
 */
export type ApiTokenLedgerSource = "json" | "none" | "param" | "query";

export type ApiTokenRouteScope = {
  ledgerFrom: ApiTokenLedgerSource;
  method: "delete" | "get" | "patch" | "post";
  /** GPT Actions 的函数名。 */
  operationId: string;
  path: string;
  /** true = 只有「可记账」令牌能用。 */
  write: boolean;
};

export const apiTokenCurrentPath = "/api/api-tokens/current";

export const apiTokenRouteScopes: readonly ApiTokenRouteScope[] = [
  {
    ledgerFrom: "none",
    operationId: "getCurrentApiToken",
    method: "get",
    path: apiTokenCurrentPath,
    write: false,
  },
  {
    ledgerFrom: "param",
    operationId: "listAccounts",
    method: "get",
    path: "/api/ledgers/{ledgerId}/accounts",
    write: false,
  },
  {
    ledgerFrom: "param",
    operationId: "listCategories",
    method: "get",
    path: "/api/ledgers/{ledgerId}/categories",
    write: false,
  },
  {
    ledgerFrom: "param",
    operationId: "createCategory",
    method: "post",
    path: "/api/ledgers/{ledgerId}/categories",
    write: true,
  },
  {
    ledgerFrom: "param",
    operationId: "updateCategory",
    method: "patch",
    path: "/api/ledgers/{ledgerId}/categories/{categoryId}",
    write: true,
  },
  {
    ledgerFrom: "param",
    operationId: "deleteCategory",
    method: "delete",
    path: "/api/ledgers/{ledgerId}/categories/{categoryId}",
    write: true,
  },
  {
    ledgerFrom: "param",
    operationId: "listMerchants",
    method: "get",
    path: "/api/ledgers/{ledgerId}/merchants",
    write: false,
  },
  {
    ledgerFrom: "param",
    operationId: "listMerchantOptions",
    method: "get",
    path: "/api/ledgers/{ledgerId}/merchants/options",
    write: false,
  },
  {
    ledgerFrom: "param",
    operationId: "createMerchant",
    method: "post",
    path: "/api/ledgers/{ledgerId}/merchants",
    write: true,
  },
  {
    ledgerFrom: "query",
    operationId: "listFrequentMerchants",
    method: "get",
    path: "/api/transactions/frequent-merchants",
    write: false,
  },
  {
    ledgerFrom: "query",
    operationId: "getMerchantEntrySuggestions",
    method: "get",
    path: "/api/transactions/merchant-entry-suggestions",
    write: false,
  },
  {
    ledgerFrom: "query",
    operationId: "listMerchantRepeatPatterns",
    method: "get",
    path: "/api/transactions/merchant-repeat-patterns",
    write: false,
  },
  {
    ledgerFrom: "query",
    operationId: "listTransactionGroups",
    method: "get",
    path: "/api/transactions/groups",
    write: false,
  },
  {
    ledgerFrom: "query",
    operationId: "listTransactionGroupItems",
    method: "get",
    path: "/api/transactions/groups/{groupKey}/items",
    write: false,
  },
  {
    ledgerFrom: "query",
    operationId: "searchTransactionGroups",
    method: "get",
    path: "/api/transactions/search/groups",
    write: false,
  },
  {
    ledgerFrom: "query",
    operationId: "searchTransactionGroupItems",
    method: "get",
    path: "/api/transactions/search/groups/{monthKey}/items",
    write: false,
  },
  {
    ledgerFrom: "query",
    operationId: "getTransaction",
    method: "get",
    path: "/api/transactions/{transactionRecordId}",
    write: false,
  },
  {
    ledgerFrom: "json",
    operationId: "requestAttachmentUpload",
    method: "post",
    path: "/api/transactions/attachments/upload-requests",
    write: true,
  },
  {
    ledgerFrom: "json",
    operationId: "confirmAttachmentUpload",
    method: "post",
    path: "/api/transactions/attachments/{attachmentId}/confirm",
    write: true,
  },
  {
    ledgerFrom: "json",
    operationId: "createTransaction",
    method: "post",
    path: "/api/transactions",
    write: true,
  },
  {
    ledgerFrom: "json",
    operationId: "updateTransaction",
    method: "patch",
    path: "/api/transactions/{transactionRecordId}",
    write: true,
  },
  {
    ledgerFrom: "query",
    operationId: "deleteTransaction",
    method: "delete",
    path: "/api/transactions/{transactionRecordId}",
    write: true,
  },
  {
    ledgerFrom: "param",
    operationId: "getDashboard",
    method: "get",
    path: "/api/statistics/{ledgerId}/dashboard",
    write: false,
  },
  {
    ledgerFrom: "param",
    operationId: "getStatistics",
    method: "get",
    path: "/api/statistics/{ledgerId}",
    write: false,
  },
  {
    ledgerFrom: "none",
    operationId: "getDailyExchangeRate",
    method: "get",
    path: "/api/exchange-rates/daily",
    write: false,
  },
];

/** Hono 的路由写法（/:ledgerId）换成 OpenAPI 写法（/{ledgerId}），去掉末尾斜杠。 */
export function toOpenApiPath(routePath: string): string {
  const path = routePath.replace(/:([A-Za-z0-9_]+)(\{[^}]*\})?/g, "{$1}");
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

export function findApiTokenRouteScope(
  method: string,
  openApiPath: string,
): ApiTokenRouteScope | null {
  const normalizedMethod = method.toLowerCase();
  return (
    apiTokenRouteScopes.find(
      (scope) =>
        scope.method === normalizedMethod && scope.path === openApiPath,
    ) ?? null
  );
}

/** 按路由模板从实际路径里取出 {ledgerId}。 */
export function readLedgerIdFromPath(
  openApiPath: string,
  actualPath: string,
): string | null {
  const templateSegments = openApiPath.split("/");
  const actualSegments = actualPath.replace(/\/+$/, "").split("/");
  const index = templateSegments.indexOf("{ledgerId}");
  if (index < 0 || templateSegments.length !== actualSegments.length) {
    return null;
  }
  const segment = actualSegments[index];
  return segment ? decodeURIComponent(segment) : null;
}
