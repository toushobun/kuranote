// @vitest-environment node

import { describe, expect, it } from "vitest";

import * as accountRoutes from "internal/account/router";
import * as activityLogRoutes from "internal/activityLog/router";
import * as apiTokenRoutes from "internal/apiToken/router";
import * as authRoutes from "internal/auth/router";
import * as categoryRoutes from "internal/category/router";
import * as exchangeRateRoutes from "internal/exchangeRate/router";
import * as ledgerManagementRoutes from "internal/ledger/router";
import * as ledgerInviteRoutes from "internal/ledger/inviteRouter";
import * as merchantRoutes from "internal/merchant/router";
import * as recurringRoutes from "internal/recurring/router";
import { internalModules } from "internal/moduleRegistry";
import { apiRouter } from "internal/router";
import * as statisticsRoutes from "internal/statistics/router";
import * as transactionRoutes from "internal/transaction/router";
import * as userRoutes from "internal/user/router";

type RouteContract = {
  method: string;
  path: string;
};

type RouteNamespace = Record<string, unknown>;

type RouteSpec = {
  basePath: string;
  expectedRoutes: Record<string, RouteContract>;
  moduleName: string;
  namespace: RouteNamespace;
};

const routeSpecs: RouteSpec[] = [
  {
    basePath: "/api-tokens",
    expectedRoutes: {
      createApiTokenRoute: { method: "post", path: "/" },
      getCurrentApiTokenRoute: { method: "get", path: "/current" },
      listApiTokensRoute: { method: "get", path: "/" },
      revokeApiTokenRoute: { method: "delete", path: "/{tokenId}" },
    },
    moduleName: "apiToken",
    namespace: apiTokenRoutes,
  },
  {
    basePath: "/ledgers",
    expectedRoutes: {
      archiveAccountRoute: {
        method: "delete",
        path: "/{ledgerId}/accounts/{accountId}",
      },
      createAccountRoute: {
        method: "post",
        path: "/{ledgerId}/accounts",
      },
      getAccountsRoute: {
        method: "get",
        path: "/{ledgerId}/accounts",
      },
      updateAccountRoute: {
        method: "patch",
        path: "/{ledgerId}/accounts/{accountId}",
      },
    },
    moduleName: "account",
    namespace: accountRoutes,
  },
  {
    basePath: "/auth",
    expectedRoutes: {
      checkRegisterEmailAvailabilityRoute: {
        method: "post",
        path: "/register/email-availability",
      },
      getSessionRoute: { method: "get", path: "/session" },
      loginRoute: { method: "post", path: "/login" },
      logoutRoute: { method: "delete", path: "/session" },
      registerRoute: { method: "post", path: "/register" },
      requestRegisterOtpRoute: {
        method: "post",
        path: "/register/otp/request",
      },
      startGoogleAuthRoute: {
        method: "post",
        path: "/oauth/google/start",
      },
      submitRegisterOtpRoute: {
        method: "post",
        path: "/register/otp/verify",
      },
    },
    moduleName: "auth",
    namespace: authRoutes,
  },
  {
    basePath: "/ledgers",
    expectedRoutes: {
      batchArchiveCategoriesRoute: {
        method: "post",
        path: "/{ledgerId}/categories/batch-delete",
      },
      archiveCategoryRoute: {
        method: "delete",
        path: "/{ledgerId}/categories/{categoryId}",
      },
      createCategoryRoute: { method: "post", path: "/{ledgerId}/categories" },
      listCategoriesRoute: { method: "get", path: "/{ledgerId}/categories" },
      reorderCategoriesRoute: {
        method: "put",
        path: "/{ledgerId}/categories/order",
      },
      updateCategoryRoute: {
        method: "patch",
        path: "/{ledgerId}/categories/{categoryId}",
      },
    },
    moduleName: "category",
    namespace: categoryRoutes,
  },
  {
    basePath: "/ledger-invites",
    expectedRoutes: {
      acceptLedgerInviteRoute: { method: "post", path: "/accept" },
    },
    moduleName: "ledger-invites",
    namespace: ledgerInviteRoutes,
  },
  {
    basePath: "/ledgers",
    expectedRoutes: {
      createLedgerInviteRoute: {
        method: "post",
        path: "/{ledgerId}/invites",
      },
      createLedgerRoute: { method: "post", path: "/" },
      listAccessibleLedgersRoute: { method: "get", path: "/" },
      listPendingLedgerInvitesRoute: {
        method: "get",
        path: "/{ledgerId}/invites",
      },
      revokeLedgerInviteRoute: {
        method: "delete",
        path: "/{ledgerId}/invites/{inviteId}",
      },
      switchCurrentLedgerRoute: { method: "post", path: "/current" },
      updateLedgerSettingsRoute: {
        method: "patch",
        path: "/{ledgerId}/settings",
      },
    },
    moduleName: "ledger",
    namespace: ledgerManagementRoutes,
  },
  {
    basePath: "/ledgers",
    expectedRoutes: {
      archiveMerchantRoute: {
        method: "delete",
        path: "/{ledgerId}/merchants/{merchantId}",
      },
      createMerchantRoute: { method: "post", path: "/{ledgerId}/merchants" },
      createMerchantFromPresetRoute: {
        method: "post",
        path: "/{ledgerId}/merchant-presets/{presetKey}",
      },
      matchMerchantPresetRoute: {
        method: "get",
        path: "/{ledgerId}/merchant-presets/match",
      },
      listMerchantOptionsRoute: {
        method: "get",
        path: "/{ledgerId}/merchants/options",
      },
      listMerchantsRoute: { method: "get", path: "/{ledgerId}/merchants" },
      batchArchiveMerchantsRoute: {
        method: "post",
        path: "/{ledgerId}/merchants/batch-delete",
      },
      updateMerchantRoute: {
        method: "patch",
        path: "/{ledgerId}/merchants/{merchantId}",
      },
    },
    moduleName: "merchant",
    namespace: merchantRoutes,
  },
  {
    basePath: "/ledgers",
    expectedRoutes: {
      createRecurringEntryRoute: {
        method: "post",
        path: "/{ledgerId}/recurring-entries",
      },
      deleteRecurringEntryRoute: {
        method: "delete",
        path: "/{ledgerId}/recurring-entries/{entryId}",
      },
      getRecurringEntryRoute: {
        method: "get",
        path: "/{ledgerId}/recurring-entries/{entryId}",
      },
      listRecurringEntriesRoute: {
        method: "get",
        path: "/{ledgerId}/recurring-entries",
      },
      previewRecurringDatesRoute: {
        method: "post",
        path: "/{ledgerId}/recurring-entries/preview-dates",
      },
      skipRecurringOccurrenceRoute: {
        method: "post",
        path: "/{ledgerId}/recurring-entries/{entryId}/skip",
      },
      updateRecurringEntryRoute: {
        method: "put",
        path: "/{ledgerId}/recurring-entries/{entryId}",
      },
    },
    moduleName: "recurring",
    namespace: recurringRoutes,
  },
  {
    basePath: "/ledgers",
    expectedRoutes: {
      listActivitiesRoute: {
        method: "get",
        path: "/{ledgerId}/activities",
      },
      listActivityDayCountsRoute: {
        method: "get",
        path: "/{ledgerId}/activities/day-counts",
      },
      undoActivityRoute: {
        method: "post",
        path: "/{ledgerId}/activities/{activityId}/undo",
      },
    },
    moduleName: "activityLog",
    namespace: activityLogRoutes,
  },
  {
    basePath: "/exchange-rates",
    expectedRoutes: {
      getDailyExchangeRateRoute: { method: "get", path: "/daily" },
    },
    moduleName: "exchangeRate",
    namespace: exchangeRateRoutes,
  },
  {
    basePath: "/statistics",
    expectedRoutes: {
      getDashboardRoute: {
        method: "get",
        path: "/{ledgerId}/dashboard",
      },
      getStatisticsRoute: { method: "get", path: "/{ledgerId}" },
    },
    moduleName: "statistics",
    namespace: statisticsRoutes,
  },
  {
    basePath: "/transactions",
    expectedRoutes: {
      attachmentConfirmRoute: {
        method: "post",
        path: "/attachments/{attachmentId}/confirm",
      },
      attachmentDraftDeleteRoute: {
        method: "delete",
        path: "/attachments/{attachmentId}",
      },
      attachmentUploadRoute: {
        method: "post",
        path: "/attachments/upload-requests",
      },
      frequentMerchantsRoute: { method: "get", path: "/frequent-merchants" },
      merchantEntrySuggestionsRoute: {
        method: "get",
        path: "/merchant-entry-suggestions",
      },
      merchantRepeatPatternsRoute: {
        method: "get",
        path: "/merchant-repeat-patterns",
      },
      spendingRankingRoute: {
        method: "get",
        path: "/spending-ranking",
      },
      spendingSummaryRoute: {
        method: "get",
        path: "/spending-summary",
      },
      itemNoteCategoriesRoute: {
        method: "post",
        path: "/item-note-categories",
      },
      receiptAiRecognitionRoute: {
        method: "post",
        path: "/receipt-ai-recognitions",
      },
      transactionAttachmentsRoute: {
        method: "get",
        path: "/{transactionRecordId}/attachments",
      },
      createTransactionRoute: { method: "post", path: "/" },
      batchVoidTransactionsRoute: { method: "post", path: "/batch-delete" },
      getTransactionDetailRoute: {
        method: "get",
        path: "/{transactionRecordId}",
      },
      listTransactionGroupItemsRoute: {
        method: "get",
        path: "/groups/{groupKey}/items",
      },
      listTransactionGroupsRoute: { method: "get", path: "/groups" },
      searchTransactionGroupItemsRoute: {
        method: "get",
        path: "/search/groups/{monthKey}/items",
      },
      searchTransactionGroupsRoute: { method: "get", path: "/search/groups" },
      updateTransactionRoute: {
        method: "patch",
        path: "/{transactionRecordId}",
      },
      voidTransactionRoute: {
        method: "delete",
        path: "/{transactionRecordId}",
      },
    },
    moduleName: "transaction",
    namespace: transactionRoutes,
  },
  {
    basePath: "/users",
    expectedRoutes: {
      confirmTemporaryMemoFileUploadRoute: {
        method: "post",
        path: "/me/temporary-memo/files/{fileId}/confirm",
      },
      deleteTemporaryMemoFileRoute: {
        method: "delete",
        path: "/me/temporary-memo/files/{fileId}",
      },
      getCurrentUserProfileRoute: { method: "get", path: "/me" },
      getTemporaryMemoFileDownloadRoute: {
        method: "get",
        path: "/me/temporary-memo/files/{fileId}/download",
      },
      requestTemporaryMemoFileUploadRoute: {
        method: "post",
        path: "/me/temporary-memo/files/upload-requests",
      },
      saveTemporaryMemoRoute: { method: "put", path: "/me/temporary-memo" },
      updateCurrentUserProfileRoute: { method: "patch", path: "/me" },
    },
    moduleName: "user",
    namespace: userRoutes,
  },
];

const httpMethods = new Set([
  "delete",
  "get",
  "head",
  "options",
  "patch",
  "post",
  "put",
  "trace",
]);

function extractRouteContracts(
  namespace: RouteNamespace,
): Record<string, RouteContract> {
  return Object.fromEntries(
    Object.entries(namespace)
      .filter(([name]) => name.endsWith("Route"))
      .map(([name, value]) => {
        expect(value, name).toBeTypeOf("object");
        const route = value as Partial<RouteContract>;
        expect(route.method, `${name}.method`).toBeTypeOf("string");
        expect(route.path, `${name}.path`).toBeTypeOf("string");
        return [name, { method: route.method, path: route.path }];
      }),
  ) as Record<string, RouteContract>;
}

function normalizePath(path: string): string {
  const normalized = path.replace(/\/{2,}/g, "/");
  return normalized.length > 1 && normalized.endsWith("/")
    ? normalized.slice(0, -1)
    : normalized;
}

function toRouteKey(method: string, path: string): string {
  return `${method.toUpperCase()} ${normalizePath(path)}`;
}

describe("internal route registry", () => {
  it("Module Registry 保持既有模块顺序与 basePath", () => {
    expect(
      internalModules.map(({ basePath, name }) => ({ basePath, name })),
    ).toEqual([
      { basePath: "/auth", name: "auth" },
      { basePath: "/ledgers", name: "ledger" },
      { basePath: "/ledger-invites", name: "ledger-invites" },
      { basePath: "/ledgers", name: "account" },
      { basePath: "/ledgers", name: "category" },
      { basePath: "/ledgers", name: "merchant" },
      { basePath: "/ledgers", name: "recurring" },
      { basePath: "/ledgers", name: "activityLog" },
      { basePath: "/exchange-rates", name: "exchangeRate" },
      { basePath: "/transactions", name: "transaction" },
      { basePath: "/statistics", name: "statistics" },
      { basePath: "/users", name: "user" },
      { basePath: "/api-tokens", name: "apiToken" },
    ]);
  });

  it("所有 Route Contract 保持既有 Method 与相对 Path", () => {
    for (const { expectedRoutes, moduleName, namespace } of routeSpecs) {
      expect(extractRouteContracts(namespace), moduleName).toEqual(
        expectedRoutes,
      );
    }
  });

  it("OpenAPI 文档保持最终 Method 与完整 URL", () => {
    const document = apiRouter.getOpenAPIDocument({
      info: { title: "KuraNote API", version: "test" },
      openapi: "3.0.0",
    });
    const actualRoutes = Object.entries(document.paths ?? {})
      .flatMap(([path, pathItem]) =>
        Object.keys(pathItem ?? {})
          .filter((method) => httpMethods.has(method))
          .map((method) => toRouteKey(method, path)),
      )
      .sort();
    const expectedRoutes = routeSpecs
      .flatMap(({ basePath, expectedRoutes }) =>
        Object.values(expectedRoutes).map(({ method, path }) =>
          toRouteKey(method, `/api${basePath}${path}`),
        ),
      )
      .sort();

    expect(actualRoutes).toEqual(expectedRoutes);
  });
});
