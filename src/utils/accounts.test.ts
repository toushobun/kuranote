import { describe, expect, it } from "vitest";

import {
  accountHolderOptionsFixture,
  createMemberAccountHolder,
  createPlaceholderAccountHolder,
} from "test/mocks/accountHolders";
import {
  formatAccountHolderChipLabel,
  formatAmount,
  getAccountCurrencyOptions,
} from "utils/accounts";

describe("formatAccountHolderChipLabel", () => {
  it("成员显示名称，待邀请成员带「（待邀请）」", () => {
    const member = createMemberAccountHolder(accountHolderOptionsFixture[0]!);
    expect(formatAccountHolderChipLabel(member)).toBe(member.display_name);
    expect(formatAccountHolderChipLabel(createPlaceholderAccountHolder())).toBe(
      "奶奶（待邀请）",
    );
  });
});

describe("formatAmount", () => {
  it("可以按指定货币格式化 number 输入", () => {
    expect(formatAmount(1200, "JPY")).toBe("¥1,200");
  });

  it("可以按指定货币格式化数字字符串输入", () => {
    expect(formatAmount("1234.5", "USD")).toBe("$1,234.50");
  });

  it("金额输入无效时使用 fallback 文案", () => {
    expect(formatAmount("not-a-number", "JPY")).toBe("not-a-number JPY");
  });

  it("金额输入为 null 时使用 fallback 文案", () => {
    expect(formatAmount(null, "JPY")).toBe("-- JPY");
  });

  it("Intl 无法格式化货币时使用 fallback 文案", () => {
    expect(formatAmount(1200, "INVALID")).toBe("1200 INVALID");
  });

  it("人民币金额格式化为「金额元」而非「元 金额」", () => {
    expect(formatAmount(1234.5, "CNY")).toBe("1,234.50元");
  });

  it("人民币负数金额保留负号在数字前", () => {
    expect(formatAmount(-1234.5, "CNY")).toBe("-1,234.50元");
  });

  it("泰铢金额使用泰铢符号而非货币代码前缀", () => {
    expect(formatAmount(1234.5, "THB")).toBe("฿1,234.50");
  });
});

describe("getAccountCurrencyOptions", () => {
  it("账本常用货币直接使用常用候选", () => {
    const options = getAccountCurrencyOptions("JPY");

    expect(options[0]).toEqual({ label: "CNY 人民币", value: "CNY" });
    expect(options.some((option) => option.value === "JPY")).toBe(true);
  });

  it("常用候选以外的币种放在最前面", () => {
    expect(getAccountCurrencyOptions("CAD")[0]).toEqual({
      label: "CAD",
      value: "CAD",
    });
  });
});
