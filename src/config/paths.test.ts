import { describe, expect, it } from "vitest";

import {
  accountEditHref,
  accountsListHref,
  merchantsListHref,
  returnToWithResult,
  routePaths,
  merchantResultValues,
  merchantsResultHref,
  accountResultValues,
  accountsNewHref,
  accountsResultHref,
  ledgerSwitchResultValues,
  ledgersResultHref,
  transactionEditHref,
  transactionEditPagePath,
  transactionResultValues,
  transactionsMonthHref,
  transactionCopyHref,
  transactionsNewEntryHref,
  transactionsResultHref,
  transactionsSearchHref,
} from "./paths";

describe("ledger list paths", () => {
  it("生成带切换成功结果的账本列表路由", () => {
    expect(ledgersResultHref(ledgerSwitchResultValues.switched)).toBe(
      "/ledgers?result=switched",
    );
  });
});

describe("account paths", () => {
  it("生成带保存成功结果的账户路由", () => {
    expect(accountsResultHref(accountResultValues.updated)).toBe(
      "/accounts?result=updated",
    );
  });
});

describe("transaction list paths", () => {
  it("生成带保存结果的月份列表路由", () => {
    expect(
      transactionsMonthHref("2026-06", transactionResultValues.updated),
    ).toBe("/transactions?month=2026-06&result=updated");
  });

  it("生成带记账成功结果的月份列表路由", () => {
    expect(
      transactionsMonthHref("2026-06", transactionResultValues.created),
    ).toBe("/transactions?month=2026-06&result=created");
  });

  it("生成带删除成功结果的列表路由", () => {
    expect(transactionsResultHref(transactionResultValues.deleted)).toBe(
      "/transactions?result=deleted",
    );
  });

  it("生成明细搜索路由", () => {
    expect(transactionsSearchHref("便利店 午餐")).toBe(
      "/transactions/search?q=%E4%BE%BF%E5%88%A9%E5%BA%97+%E5%8D%88%E9%A4%90",
    );
  });
});

describe("transaction edit paths", () => {
  it("生成编辑记账专用路由", () => {
    expect(transactionEditHref("00000000-0000-4000-8000-000000009001")).toBe(
      "/transactions/00000000-0000-4000-8000-000000009001/edit",
    );
  });

  it("编码编辑记账路由参数", () => {
    expect(transactionEditHref("record/id with space")).toBe(
      "/transactions/record%2Fid%20with%20space/edit",
    );
  });

  it("生成带返回地址的编辑记账路由", () => {
    expect(
      transactionEditHref(
        "00000000-0000-4000-8000-000000009001",
        "/transactions/search?q=%E4%BE%BF%E5%88%A9%E5%BA%97",
      ),
    ).toBe(
      "/transactions/00000000-0000-4000-8000-000000009001/edit?returnTo=%2Ftransactions%2Fsearch%3Fq%3D%25E4%25BE%25BF%25E5%2588%25A9%25E5%25BA%2597",
    );
  });

  it("暴露 App Router 动态编辑页路径", () => {
    expect(transactionEditPagePath).toBe(
      "/transactions/[transactionRecordId]/edit",
    );
  });
});

describe("merchant paths", () => {
  it("生成带新增保存成功结果的商家列表路由", () => {
    expect(merchantsResultHref(merchantResultValues.created)).toBe(
      "/merchants?result=created",
    );
  });

  it("生成带保存成功结果的商家列表路由", () => {
    expect(merchantsResultHref(merchantResultValues.updated)).toBe(
      "/merchants?result=updated",
    );
  });
});

describe("transaction setup paths", () => {
  it("生成带 returnTo 的账户新增路由", () => {
    expect(
      accountsNewHref(transactionsNewEntryHref({ method: "transfer" })),
    ).toBe("/accounts/new?returnTo=%2Ftransactions%2Fnew%3Fmethod%3Dtransfer");
  });

  it("没有 returnTo 时账户新增路由不带参数", () => {
    expect(accountsNewHref()).toBe("/accounts/new");
  });
});

describe("transaction entry paths", () => {
  it("从商家记账不带 method", () => {
    expect(transactionsNewEntryHref({ method: "merchant" })).toBe(
      "/transactions/new",
    );
  });

  it("账户周转只带 method", () => {
    expect(transactionsNewEntryHref({ method: "transfer" })).toBe(
      "/transactions/new?method=transfer",
    );
  });

  it("复制记录带原记录与返回地址，账户周转另带 method", () => {
    expect(
      transactionCopyHref({
        method: "merchant",
        recordId: "r-1",
        returnTo: "/transactions",
      }),
    ).toBe("/transactions/new?copyFrom=r-1&returnTo=%2Ftransactions");
    expect(transactionCopyHref({ method: "transfer", recordId: "r-2" })).toBe(
      "/transactions/new?method=transfer&copyFrom=r-2",
    );
  });
});

describe("管理列表的返回网址", () => {
  it("列表网址只带非默认的搜索词 / 筛选", () => {
    expect(merchantsListHref("  LIFE ")).toBe("/merchants?q=LIFE");
    expect(merchantsListHref("")).toBe("/merchants");
    expect(accountsListHref("bank")).toBe("/accounts?type=bank");
    expect(accountEditHref("a-1", "/accounts?type=bank")).toBe(
      `/accounts/a-1/edit?returnTo=${encodeURIComponent("/accounts?type=bank")}`,
    );
  });

  it("保存后回到列表页时带上保存结果，回到其他页面时原样返回", () => {
    expect(
      returnToWithResult(
        "/merchants?q=LIFE",
        routePaths.merchants,
        "updated",
        "/merchants?result=updated",
      ),
    ).toBe("/merchants?q=LIFE&result=updated");
    expect(
      returnToWithResult(
        "/merchants/m-1?returnTo=%2Fmerchants%3Fq%3DLIFE",
        routePaths.merchants,
        "updated",
        "/merchants?result=updated",
      ),
    ).toBe("/merchants/m-1?returnTo=%2Fmerchants%3Fq%3DLIFE");
    expect(
      returnToWithResult(
        null,
        routePaths.accounts,
        "updated",
        "/accounts?result=updated",
      ),
    ).toBe("/accounts?result=updated");
  });
});
