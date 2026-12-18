import { describe, expect, it } from "vitest";

import { categoryIconOptions, defaultCategoryIcon } from "config/categoryIcons";
import {
  defaultMerchantTagIcon,
  merchantTagIconOptions,
} from "config/merchantTagIcons";

import { matchKuraItemIconByName } from "./kuraItemIconMatch";

function matchCategory(name: string) {
  return matchKuraItemIconByName(
    name,
    categoryIconOptions,
    defaultCategoryIcon,
  );
}

describe("matchKuraItemIconByName", () => {
  it("名称与图标名称相同时使用该图标，图标名称优先于关键词", () => {
    expect(matchCategory("咖啡")).toBe("coffee");
    expect(matchCategory("电费")).toBe("electricity");
  });

  it("名称与图标关键词相同时使用该图标", () => {
    expect(matchCategory("外食")).toBe("noodles");
    expect(matchCategory(" 房租 ")).toBe("home");
  });

  it("名称包含图标名称或关键词时使用最长的匹配", () => {
    expect(matchCategory("公司咖啡")).toBe("coffee");
    expect(matchCategory("工资收入")).toBe("income");
  });

  it("英文名称不区分大小写", () => {
    expect(matchCategory("ktv")).toBe("karaoke");
  });

  it("找不到时使用指定的默认图标", () => {
    expect(matchCategory("没有对应图标的分类")).toBe("default");
    expect(matchCategory("   ")).toBe("default");
    expect(
      matchKuraItemIconByName(
        "没有对应图标的分类",
        merchantTagIconOptions,
        defaultMerchantTagIcon,
      ),
    ).toBe("tag-default");
  });

  it("商家分类按商家分类的图标选项匹配", () => {
    expect(
      matchKuraItemIconByName(
        "便利店",
        merchantTagIconOptions,
        defaultMerchantTagIcon,
      ),
    ).toBe("convenience-store");
  });
});
