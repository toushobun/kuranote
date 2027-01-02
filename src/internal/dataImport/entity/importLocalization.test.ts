import { afterEach, describe, expect, it } from "vitest";

import { enMessages } from "i18n/messages/en";
import { setI18nRuntime } from "i18n/translate";

import {
  findImportAccountType,
  localizeImportColumn,
  localizeImportSheet,
  localizeImportValue,
  toCanonicalImportColumn,
  toCanonicalImportSheetName,
  toCanonicalImportValue,
} from "./importLocalization";

afterEach(() => {
  delete (globalThis as Record<symbol, unknown>)[
    Symbol.for("kuranote.i18n.runtime")
  ];
});

describe("导入：三种语言都换成简体中文", () => {
  it("列名", () => {
    expect(toCanonicalImportColumn("商家")).toBe("商家");
    expect(toCanonicalImportColumn(" お店 ")).toBe("商家");
    expect(toCanonicalImportColumn("From account type")).toBe("转出账户类型");
    expect(toCanonicalImportColumn("不认识的列")).toBe("不认识的列");
  });

  it("工作表名与固定取值", () => {
    expect(toCanonicalImportSheetName("振替")).toBe("转账");
    expect(toCanonicalImportSheetName("Balance changes")).toBe("余额变更");
    expect(toCanonicalImportValue("Income")).toBe("收入");
    expect(toCanonicalImportValue("はい")).toBe("是");
    expect(toCanonicalImportValue("随便写")).toBe("随便写");
  });

  it("账户类型", () => {
    expect(findImportAccountType("银行卡")).toBe("bank");
    expect(findImportAccountType("クレジットカード")).toBe("credit_card");
    expect(findImportAccountType("E-wallet")).toBe("e_money");
    expect(findImportAccountType("不认识")).toBeNull();
  });
});

describe("导出：按当前语言写", () => {
  it("简体中文原样", () => {
    expect(localizeImportColumn("原支出行")).toBe("原支出行");
    expect(localizeImportSheet("incomeExpense")).toBe("收支");
  });

  it("英语", () => {
    setI18nRuntime({ getLocale: () => "en", getMessages: () => enMessages });

    expect(localizeImportColumn("原支出行")).toBe("Original expense row");
    expect(localizeImportSheet("transfer")).toBe("Transfers");
    expect(localizeImportValue("支出")).toBe("Expense");
  });
});
