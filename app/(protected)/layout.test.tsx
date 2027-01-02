// @vitest-environment node

import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentLedgerContext: vi.fn(),
  scheduleRecurringAutoEntries: vi.fn(),
  ProtectedLayoutShell: vi.fn(() => null),
  TransactionSaveQueueProvider: vi.fn(() => null),
  PageCacheScopeProvider: vi.fn(() => null),
}));

vi.mock("lib/pageCache/PageCacheScope", async (importOriginal) => ({
  ...(await importOriginal<typeof import("lib/pageCache/PageCacheScope")>()),
  PageCacheScopeProvider: mocks.PageCacheScopeProvider,
}));

vi.mock("internal/ledger/adapter/next/currentLedger", () => ({
  getCurrentLedgerContext: mocks.getCurrentLedgerContext,
}));
vi.mock("templates/protected/ProtectedLayoutShell", () => ({
  ProtectedLayoutShell: mocks.ProtectedLayoutShell,
}));

vi.mock(
  "organisms/transactions/TransactionSaveQueue/TransactionSaveQueueProvider",
  () => ({ TransactionSaveQueueProvider: mocks.TransactionSaveQueueProvider }),
);

vi.mock("internal/recurring/adapter/next/recurringAutoOnVisit", () => ({
  scheduleRecurringAutoEntries: mocks.scheduleRecurringAutoEntries,
}));

vi.mock("internal/user/adapter/next/actions", () => ({
  updatePickerColumns: vi.fn(),
}));

import { defaultPickerPreferences } from "internal/user";
import { LocaleCookieSync } from "organisms/settings/LocaleSettings/LocaleCookieSync";
import ProtectedLayout from "./layout";

function getCacheScope(result: ReactElement<Record<string, unknown>>) {
  return result.props.children as ReactElement<Record<string, unknown>>;
}

function getShell(result: ReactElement<Record<string, unknown>>) {
  return getCacheScope(result).props.children as ReactElement<
    Record<string, unknown>
  >;
}

describe("ProtectedLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentLedgerContext.mockResolvedValue({
      currentLedger: { currentUserRole: "owner", id: "ledger-1" },
      email: "user@example.com",
      themeKey: "emeraldMorning",
      userId: "user-1",
      transactionColorScheme: "expense_red_income_green",
      pickerPreferences: {
        merchantPickerColumns: 6,
        categoryPickerColumns: 4,
        accountPickerColumns: 4,
        frequentMerchantCount: 24,
        recommendedAccountCount: 3,
      },
    });
  });

  it("复用当前账本上下文中的主题与配色偏好并注入应用外壳", async () => {
    const result = (await ProtectedLayout({
      children: <div>内容</div>,
    })) as ReactElement<Record<string, unknown>>;

    expect(mocks.getCurrentLedgerContext).toHaveBeenCalledOnce();
    expect(mocks.scheduleRecurringAutoEntries).toHaveBeenCalledWith("ledger-1");
    expect(result.type).toBe(mocks.TransactionSaveQueueProvider);
    expect(result.props.ledgerId).toBe("ledger-1");
    // 页面本地缓存按账号 + 账本分开（#1171）。
    expect(getCacheScope(result).props.scope).toBe("user-1:ledger-1");
    const shell = getShell(result);
    expect(shell.type).toBe(mocks.ProtectedLayoutShell);
    expect(shell.props).toMatchObject({
      canWriteTransactions: true,
      themeKey: "emeraldMorning",
      transactionColorScheme: "expense_red_income_green",
      pickerPreferences: {
        merchantPickerColumns: 6,
        categoryPickerColumns: 4,
        accountPickerColumns: 4,
        frequentMerchantCount: 24,
        recommendedAccountCount: 3,
      },
    });
  });

  it("上下文没有主题与配色值时回退到默认值", async () => {
    mocks.getCurrentLedgerContext.mockResolvedValue({
      currentLedger: null,
      email: "user@example.com",
    });

    const result = (await ProtectedLayout({
      children: <div>内容</div>,
    })) as ReactElement<Record<string, unknown>>;

    expect(result.props.ledgerId).toBeNull();
    expect(getCacheScope(result).props.scope).toBeNull();
    const shell = getShell(result);
    expect(shell.props.themeKey).toBe("amberWarmth");
    expect(shell.props.transactionColorScheme).toBe("expense_green_income_red");
    expect(shell.props.pickerPreferences).toEqual(defaultPickerPreferences);
  });

  function findLocaleSync(shell: ReactElement<Record<string, unknown>>) {
    const children = shell.props.children as unknown[];
    return children.find(
      (child) => (child as ReactElement | null)?.type === LocaleCookieSync,
    ) as ReactElement<{ locale: string }> | undefined;
  }

  it("账号里的语言和这次渲染的语言不同时同步 cookie", async () => {
    mocks.getCurrentLedgerContext.mockResolvedValue({
      currentLedger: null,
      email: "user@example.com",
      locale: "ja",
    });

    const result = (await ProtectedLayout({
      children: <div>内容</div>,
    })) as ReactElement<Record<string, unknown>>;

    expect(findLocaleSync(getShell(result))?.props.locale).toBe("ja");
  });

  it("语言一致或账号没选过语言时不同步", async () => {
    for (const locale of ["zh-CN", undefined]) {
      mocks.getCurrentLedgerContext.mockResolvedValue({
        currentLedger: null,
        email: "user@example.com",
        locale,
      });

      const result = (await ProtectedLayout({
        children: <div>内容</div>,
      })) as ReactElement<Record<string, unknown>>;

      expect(findLocaleSync(getShell(result))).toBeUndefined();
    }
  });
});
