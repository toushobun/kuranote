// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import { translate } from "i18n/translate";
import { noLedgerMessages } from "config/noLedgerMessages";
import { routePaths } from "config/paths";
import { NoLedgerPageTemplate } from "templates/ledgers/NoLedgerPage";
import { LedgersActionStateTemplate } from "templates/ledgers/LedgersActionState";
import { SettingsCachedView } from "templates/settings/SettingsCachedPage";
import { SettingsPreferencesTemplate } from "templates/settings/SettingsPreferences";

import AccountsPage from "./accounts/(index)/page";
import AccountEditPage from "./accounts/[accountId]/edit/page";
import AccountCreatePage from "./accounts/new/page";
import CategoriesRoute from "./categories/(index)/page";
import LedgersRoute from "./ledgers/(index)/page";
import LedgerSettingsRoute from "./ledgers/[ledgerId]/settings/page";
import MerchantsPage from "./merchants/(index)/page";
import MerchantEditPage from "./merchants/[merchantId]/edit/page";
import MerchantCreatePage from "./merchants/new/page";
import SettingsRoute from "./settings/(index)/page";
import SettingsDataRoute from "./settings/data/(index)/page";
import SettingsDataExportRoute from "./settings/data/export/page";
import SettingsDataImportRoute from "./settings/data/import/(index)/page";
import SettingsDataImportSuishoujiRoute from "./settings/data/import/suishouji/page";
import SettingsPreferencesRoute from "./settings/preferences/page";
import StatisticsRoute from "./statistics/page";
import TransactionsPage from "./transactions/(index)/page";
import TransactionEditPage from "./transactions/[transactionRecordId]/edit/page";
import TransactionsNewPage from "./transactions/new/page";
import TransactionSearchPage from "./transactions/search/page";

const mocks = vi.hoisted(() => ({
  getCurrentLedgerContext: vi.fn(),
  loadLedgerSetupInProgressSummary: vi.fn(),
  getMemberCounts: vi.fn(),
  readLedgerData: vi.fn(() => {
    throw new Error("无账本时不应读取账本业务数据");
  }),
  redirect: vi.fn((href: string) => {
    throw new Error(`NEXT_REDIRECT:${href}`);
  }),
  wizardActions: {},
}));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  redirect: mocks.redirect,
}));
vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  getCurrentLedgerContext: mocks.getCurrentLedgerContext,
  getCurrentLedgerOrRedirect: mocks.readLedgerData,
  requireCurrentUserAndLedger: mocks.readLedgerData,
}));
vi.mock("internal/user/adapter/next/loadHomeGreetingSettings", () => ({
  loadHomeGreetingSettings: vi.fn(async () => ({
    enabled: true,
    holidayCountries: ["CN"],
  })),
}));
vi.mock("internal/user/adapter/next/loadSettingsMenuProfile", () => ({
  loadSettingsMenuProfile: vi.fn(async () => ({
    avatarUrl: null,
    displayName: "小布",
  })),
}));
vi.mock("internal/ledger/adapter/next/loadLedgerSetupWizard", () => ({
  loadLedgerSetupInProgressSummary: mocks.loadLedgerSetupInProgressSummary,
}));
vi.mock(
  "internal/ledger/adapter/next/ledgerSetupWizardLauncherActions",
  () => ({
    ledgerSetupWizardLauncherActions: mocks.wizardActions,
  }),
);
vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: vi.fn(async () => ({})),
}));
vi.mock("internal/container", () => ({
  createRequestContainer: () => ({
    ledger: { service: { getMemberCounts: mocks.getMemberCounts } },
  }),
}));
vi.mock("internal/transaction/adapter/next/loadTransactionViews", () => ({
  loadStep4TransactionGroupItems: mocks.readLedgerData,
  loadStep4TransactionGroupPage: mocks.readLedgerData,
  loadStep4TransactionGroupView: mocks.readLedgerData,
  loadTransactionFilterOptions: mocks.readLedgerData,
  loadTransactionMerchantTotal: mocks.readLedgerData,
  loadTransactionSearchGroupItems: mocks.readLedgerData,
  loadTransactionSearchGroupPage: mocks.readLedgerData,
  loadTransactionSearchView: mocks.readLedgerData,
  loadNewTransactionView: mocks.readLedgerData,
  loadEditTransactionView: mocks.readLedgerData,
  loadRefundPickerPage: mocks.readLedgerData,
  loadReimbursementPickerPage: mocks.readLedgerData,
}));
vi.mock("./transactions/loadReceiptCreationView", () => ({
  loadReceiptCreationView: mocks.readLedgerData,
}));
vi.mock("internal/statistics/adapter/next/loadStatisticsViews", () => ({
  loadStatisticsView: mocks.readLedgerData,
}));
vi.mock("internal/account/adapter/next/loadAccountsView", () => ({
  loadAccountsView: mocks.readLedgerData,
  loadAccountCreateView: mocks.readLedgerData,
  loadAccountEditView: mocks.readLedgerData,
}));
vi.mock("internal/merchant/adapter/next/loadMerchantsView", () => ({
  loadMerchantsView: mocks.readLedgerData,
}));
vi.mock("internal/merchant/adapter/next/loadMerchantEditorViews", () => ({
  loadMerchantCreateView: mocks.readLedgerData,
  loadMerchantEditView: mocks.readLedgerData,
}));
vi.mock("internal/dataImport/adapter/next/loadSuishoujiImportOptions", () => ({
  loadSuishoujiImportOptions: mocks.readLedgerData,
}));
vi.mock(
  "internal/dataImport/adapter/next/loadDataImportHolderMappingOptions",
  () => ({
    loadDataImportHolderMappingOptions: mocks.readLedgerData,
  }),
);

const searchParams = Promise.resolve({});
const id = "00000000-0000-4000-8000-000000000001";
const draft = { id, name: "家庭账本", step: 2 };

const pages = [
  ["transactions", () => TransactionsPage({ searchParams })],
  [
    "transactionSearch",
    () =>
      TransactionSearchPage({ searchParams: Promise.resolve({ q: "测试" }) }),
  ],
  ["transactionNew", () => TransactionsNewPage({ searchParams })],
  [
    "transactionEdit",
    () =>
      TransactionEditPage({
        params: Promise.resolve({ transactionRecordId: id }),
      }),
  ],
  ["statistics", () => StatisticsRoute({ searchParams })],
  ["accounts", () => AccountsPage({ searchParams })],
  ["accountNew", () => AccountCreatePage({ searchParams })],
  [
    "accountEdit",
    () =>
      AccountEditPage({
        params: Promise.resolve({ accountId: id }),
        searchParams: Promise.resolve({}),
      }),
  ],
  ["merchants", () => MerchantsPage({ searchParams })],
  ["merchantNew", () => MerchantCreatePage({ searchParams })],
  [
    "merchantEdit",
    () =>
      MerchantEditPage({
        params: Promise.resolve({ merchantId: id }),
        searchParams: Promise.resolve({}),
      }),
  ],
  ["categories", () => CategoriesRoute({ searchParams })],
  ["data", SettingsDataRoute],
  ["dataImport", SettingsDataImportRoute],
  ["dataImportSuishouji", SettingsDataImportSuishoujiRoute],
  ["dataExport", SettingsDataExportRoute],
] as const;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCurrentLedgerContext.mockResolvedValue({
    currentLedger: null,
    ledgers: [],
    userId: id,
  });
  mocks.loadLedgerSetupInProgressSummary.mockResolvedValue(draft);
  mocks.getMemberCounts.mockResolvedValue(new Map());
});

describe("无账本页面入口", () => {
  it.each(pages)(
    "%s 保留标题和返回目标，不跳转或读取业务数据",
    async (key, load) => {
      const result = await load();

      expect(result.type).toBe(NoLedgerPageTemplate);
      expect(result.props).toMatchObject({
        ...noLedgerMessages.pages[key],
        setupInProgress: draft,
        setupWizardActions: mocks.wizardActions,
      });
      expect(mocks.redirect).not.toHaveBeenCalled();
      expect(mocks.readLedgerData).not.toHaveBeenCalled();
      expect(mocks.loadLedgerSetupInProgressSummary).toHaveBeenCalledOnce();
    },
  );

  const createPages = [
    ["accountNew", AccountCreatePage, translate("account.form.back")],
    ["merchantNew", MerchantCreatePage, translate("merchant.page.back")],
  ] as const;

  it.each(createPages)(
    "%s 保留合法返回目标并拒绝外部地址",
    async (key, load, label) => {
      const returnTo = routePaths.dashboard;
      const page = await load({ searchParams: Promise.resolve({ returnTo }) });
      expect(page.props.back).toEqual({ href: returnTo, label });

      const invalidPage = await load({
        searchParams: Promise.resolve({ returnTo: "//example.com" }),
      });
      expect(invalidPage.props.back).toEqual(noLedgerMessages.pages[key].back);
    },
  );

  it("转账入口保留转账标题", async () => {
    const page = await TransactionsNewPage({
      searchParams: Promise.resolve({ method: "transfer" }),
    });

    expect(page.props.title).toBe(
      translate("transactionStepFlow.flow.transferTitle"),
    );
  });

  it("没有创建中账本时传递空摘要", async () => {
    mocks.loadLedgerSetupInProgressSummary.mockResolvedValue(null);

    const result = await AccountsPage({ searchParams });

    expect(result.props.setupInProgress).toBeNull();
  });

  it("我的页面不跳转且当前账本名称为空", async () => {
    const result = await SettingsRoute();

    expect(result.type).toBe(SettingsCachedView);
    // 没有账本时不存本地缓存（#1171）。
    expect(result.props.cacheable).toBe(false);
    expect(result.props.data.currentLedgerName).toBeNull();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("账本管理页保留创建中账本且当前账本为空", async () => {
    const result = await LedgersRoute({ searchParams });

    expect(result.type).toBe(LedgersActionStateTemplate);
    expect(result.props).toMatchObject({
      currentLedgerId: null,
      ledgers: [],
      setupInProgress: draft,
    });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("账本设置页转到账本管理", async () => {
    await expect(
      LedgerSettingsRoute({
        params: Promise.resolve({ ledgerId: id }),
        searchParams,
      }),
    ).rejects.toThrow(`NEXT_REDIRECT:${routePaths.ledgers}`);
    expect(mocks.redirect).toHaveBeenCalledExactlyOnceWith(routePaths.ledgers);
  });

  it("偏好设置页不依赖当前账本", async () => {
    const result = await SettingsPreferencesRoute();

    expect(result.type).toBe(SettingsPreferencesTemplate);
    expect(mocks.getCurrentLedgerContext).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
