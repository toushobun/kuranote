// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import { createLedgerSetupProgressFixture } from "test/mocks/ledgerSetup";

import {
  loadLedgerSetupInProgressSummary,
  loadLedgerSetupWizard,
  readLedgerSetupProgress,
} from "./loadLedgerSetupWizard";

const mocks = vi.hoisted(() => ({
  createDependencies: vi.fn(),
  getCreateDefaults: vi.fn(),
  getCurrentLedgerContext: vi.fn(),
  getCurrentUserSetup: vi.fn(),
  getTemplate: vi.fn(),
  listDefaultRootCategories: vi.fn(),
}));

vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  getCurrentLedgerContext: mocks.getCurrentLedgerContext,
}));

vi.mock("internal/shared/context/createServerRequestDependencies", () => ({
  createServerRequestDependencies: mocks.createDependencies,
}));

vi.mock("internal/container", () => ({
  createRequestContainer: () => ({
    ledger: {
      service: { getCreateDefaults: mocks.getCreateDefaults },
      setupService: {
        getCurrentUserSetup: mocks.getCurrentUserSetup,
        getTemplate: mocks.getTemplate,
        listDefaultRootCategories: mocks.listDefaultRootCategories,
      },
    },
  }),
}));

const defaults = {
  baseCurrency: "JPY",
  displayColor: "amber" as const,
  displayName: "淞文",
  ledgerName: "家庭账本",
};

const progress = createLedgerSetupProgressFixture();
const template = { currency: "JPY", version: 1 };
const defaultRootCategories = [
  { iconName: "income", name: "工资收入" },
  { iconName: "dining", name: "饮食" },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createDependencies.mockResolvedValue({});
  mocks.getCurrentLedgerContext.mockResolvedValue({
    currentLedger: { baseCurrency: "USD" },
    email: "user@example.com",
    userId: "user-1",
  });
  mocks.getCreateDefaults.mockResolvedValue({ defaults });
  mocks.getCurrentUserSetup.mockResolvedValue(progress.setup);
  mocks.getTemplate.mockReturnValue(template);
  mocks.listDefaultRootCategories.mockResolvedValue(defaultRootCategories);
});

describe("readLedgerSetupProgress", () => {
  it("返回创建中账本与其默认货币对应的模板", async () => {
    await expect(
      readLedgerSetupProgress({
        getCurrentUserSetup: mocks.getCurrentUserSetup,
        getTemplate: mocks.getTemplate,
      }),
    ).resolves.toEqual({ setup: progress.setup, template });
    expect(mocks.getTemplate).toHaveBeenCalledWith("jp");
  });

  it("没有创建中账本时返回 null 且不读取模板", async () => {
    mocks.getCurrentUserSetup.mockResolvedValue(null);

    await expect(
      readLedgerSetupProgress({
        getCurrentUserSetup: mocks.getCurrentUserSetup,
        getTemplate: mocks.getTemplate,
      }),
    ).resolves.toBeNull();
    expect(mocks.getTemplate).not.toHaveBeenCalled();
  });
});

describe("loadLedgerSetupWizard", () => {
  it("返回第 1 步默认值、创建中账本进度与默认大分类", async () => {
    await expect(loadLedgerSetupWizard()).resolves.toEqual({
      defaultRootCategories,
      defaults,
      progress: { setup: progress.setup, template },
    });
    expect(mocks.getCreateDefaults).toHaveBeenCalledWith({
      email: "user@example.com",
      inheritedCurrency: "USD",
      userId: "user-1",
    });
  });

  it("读取失败时不吞掉异常", async () => {
    mocks.getCurrentUserSetup.mockRejectedValue(new Error("load failed"));

    await expect(loadLedgerSetupWizard()).rejects.toThrow("load failed");
  });

  it("默认大分类读取失败时不吞掉异常", async () => {
    mocks.listDefaultRootCategories.mockRejectedValue(
      new Error("categories failed"),
    );

    await expect(loadLedgerSetupWizard()).rejects.toThrow("categories failed");
  });
});

describe("loadLedgerSetupInProgressSummary", () => {
  it("只返回创建中账本的 ID、名称与步骤，不读取模板与默认分类", async () => {
    await expect(loadLedgerSetupInProgressSummary()).resolves.toEqual({
      id: progress.setup.id,
      name: progress.setup.name,
      step: progress.setup.step,
    });
    expect(mocks.getTemplate).not.toHaveBeenCalled();
    expect(mocks.listDefaultRootCategories).not.toHaveBeenCalled();
    expect(mocks.getCreateDefaults).not.toHaveBeenCalled();
  });

  it("没有创建中账本时返回 null", async () => {
    mocks.getCurrentUserSetup.mockResolvedValue(null);

    await expect(loadLedgerSetupInProgressSummary()).resolves.toBeNull();
  });

  it("读取失败时不吞掉异常", async () => {
    mocks.getCurrentUserSetup.mockRejectedValue(new Error("load failed"));

    await expect(loadLedgerSetupInProgressSummary()).rejects.toThrow(
      "load failed",
    );
  });
});
