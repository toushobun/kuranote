// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  ledger: vi.fn(),
  account: vi.fn(),
  merchant: vi.fn(),
  category: vi.fn(),
}));
vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  requireCurrentUserAndLedger: mocks.ledger,
}));
vi.mock("internal/account/adapter/next/loadAccountsView", () => ({
  loadAccountCreateView: mocks.account,
}));
vi.mock("internal/merchant/adapter/next/loadMerchantEditorViews", () => ({
  loadMerchantCreateView: mocks.merchant,
}));
vi.mock("internal/account/adapter/next/actions", () => ({
  createAccount: vi.fn(),
}));
vi.mock("internal/merchant/adapter/next/actions", () => ({
  createMerchant: vi.fn(),
  fetchMerchantIcon: vi.fn(),
}));
vi.mock("internal/category/adapter/next/actions", () => ({
  createCategory: vi.fn(),
}));
vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: vi.fn(async () => ({})),
}));
vi.mock("internal/container", () => ({
  createRequestContainer: () => ({
    category: { service: { getCategoriesView: mocks.category } },
  }),
}));
import { loadReceiptCreationView } from "./loadReceiptCreationView";

describe("loadReceiptCreationView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.account.mockResolvedValue({ baseCurrency: "JPY" });
    mocks.merchant.mockResolvedValue({ tags: [] });
    mocks.category.mockResolvedValue({ parentOptions: [] });
  });
  it.each(["member", "viewer"])(
    "%s 无管理权限时不加载新增数据",
    async (role) => {
      mocks.ledger.mockResolvedValue({
        currentLedger: { id: "ledger", currentUserRole: role },
        userId: "user",
      });
      expect(await loadReceiptCreationView()).toBeNull();
      expect(mocks.account).not.toHaveBeenCalled();
      expect(mocks.merchant).not.toHaveBeenCalled();
      expect(mocks.category).not.toHaveBeenCalled();
    },
  );
  it.each(["owner", "admin"])(
    "%s 复用三个独立新增页读取及 Action",
    async (role) => {
      mocks.ledger.mockResolvedValue({
        currentLedger: { id: "ledger", currentUserRole: role },
        userId: "user",
      });
      expect(await loadReceiptCreationView()).toMatchObject({
        category: {
          parentOptions: [],
          createCategoryAction: expect.any(Function),
        },
        account: {
          baseCurrency: "JPY",
          createAccountAction: expect.any(Function),
        },
        merchant: {
          tags: [],
          createMerchantAction: expect.any(Function),
          fetchIconAction: expect.any(Function),
        },
      });
      expect(mocks.account).toHaveBeenCalledOnce();
      expect(mocks.merchant).toHaveBeenCalledOnce();
      expect(mocks.category).toHaveBeenCalledWith({
        ledgerId: "ledger",
        userId: "user",
      });
    },
  );
});
