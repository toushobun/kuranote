import { describe, expect, it } from "vitest";

import {
  createMerchantAliasRow,
  createMerchantRow,
} from "@/test/mocks/merchants";

import {
  filterMerchantsByKeyword,
  findMerchantKeywordMatch,
  getMerchantInitial,
  getMerchantSearchTexts,
  getWebsiteDisplayDomain,
  matchesMerchantKeyword,
  normalizeSearchText,
  resolveMerchantDisplayName,
} from "utils/merchants";

describe("getMerchantInitial", () => {
  it("英文商家名返回大写首字母", () => {
    expect(getMerchantInitial("amazon")).toBe("A");
  });

  it("中文商家名返回第一个字符", () => {
    expect(getMerchantInitial("罗森")).toBe("罗");
  });

  it("日文商家名返回第一个字符", () => {
    expect(getMerchantInitial("スギ薬局")).toBe("ス");
  });

  it("空字符串返回 fallback", () => {
    expect(getMerchantInitial("")).toBe("?");
  });

  it("取首字母前会去掉前后空格", () => {
    expect(getMerchantInitial("  life")).toBe("L");
  });
});

describe("normalizeSearchText", () => {
  it("会去掉前后空格", () => {
    expect(normalizeSearchText("  LIFE  ")).toBe("life");
  });

  it("会将英文文本转为小写", () => {
    expect(normalizeSearchText("Amazon")).toBe("amazon");
  });

  it("中文文本保持原样用于搜索", () => {
    expect(normalizeSearchText(" 来福 ")).toBe("来福");
  });

  it("日文文本保持原样用于搜索", () => {
    expect(normalizeSearchText(" ライフ ")).toBe("ライフ");
  });
});

describe("resolveMerchantDisplayName", () => {
  it("首选别名存在时使用首选别名", () => {
    expect(resolveMerchantDisplayName("LIFE超市", "来福")).toBe("来福");
  });

  it("没有首选别名时使用正式名", () => {
    expect(resolveMerchantDisplayName("LIFE超市", null)).toBe("LIFE超市");
  });
});

describe("matchesMerchantKeyword", () => {
  const texts = getMerchantSearchTexts({
    name: "麦当劳",
    aliases: [{ alias: "日本マクドナルド" }, { alias: "McDonald's" }],
    note: "  附近的 Drive Thru  ",
  });

  it("返回首个命中的文本与种类，优先显示名", () => {
    expect(findMerchantKeywordMatch(texts, " MCDONALD ")).toEqual({
      kind: "alias",
      text: "McDonald's",
    });
    expect(findMerchantKeywordMatch(texts, "drive thru")).toEqual({
      kind: "note",
      text: "  附近的 Drive Thru  ",
    });
    expect(findMerchantKeywordMatch(texts, "麦当")).toEqual({
      kind: "formal",
      text: "麦当劳",
    });
    const overlapping = getMerchantSearchTexts({
      name: "LIFE",
      aliases: [{ alias: "LIFE超市" }],
      note: null,
    });
    expect(findMerchantKeywordMatch(overlapping, "life", "LIFE超市")).toEqual({
      kind: "alias",
      text: "LIFE超市",
    });
    expect(findMerchantKeywordMatch(texts, "  ")).toBeUndefined();
    expect(findMerchantKeywordMatch(texts, "星巴克")).toBeUndefined();
  });

  it.each(["麦当", "日本マクド", " MCDONALD ", " drive thru ", "  "])(
    "匹配任一搜索文本：%s",
    (keyword) => {
      expect(matchesMerchantKeyword(texts, keyword)).toBe(true);
    },
  );

  it("所有文本均不包含关键词时不命中", () => {
    expect(matchesMerchantKeyword(texts, "星巴克")).toBe(false);
  });
});

describe("filterMerchantsByKeyword", () => {
  const merchants = [
    createMerchantRow({
      aliases: [createMerchantAliasRow({ alias: "来福" })],
      name: "LIFE超市",
      note: "家附近的超市",
    }),
    createMerchantRow({
      id: "00000000-0000-4000-8000-000000001002",
      name: "Amazon",
    }),
  ];

  it("别名包含搜索词时返回对应商家", () => {
    expect(filterMerchantsByKeyword(merchants, " 来福 ")).toEqual([
      merchants[0],
    ]);
  });

  it("正式名匹配不区分英文大小写", () => {
    expect(filterMerchantsByKeyword(merchants, "amazon")).toEqual([
      merchants[1],
    ]);
  });

  it("备注包含搜索词时返回对应商家", () => {
    expect(filterMerchantsByKeyword(merchants, "家附近")).toEqual([
      merchants[0],
    ]);
  });

  it("空搜索词返回原列表", () => {
    expect(filterMerchantsByKeyword(merchants, "  ")).toBe(merchants);
  });
});

describe("getWebsiteDisplayDomain", () => {
  it("去掉协议、www. 与末尾路径", () => {
    expect(getWebsiteDisplayDomain("https://www.skylark.co.jp/gusto/")).toBe(
      "skylark.co.jp",
    );
  });

  it("没有 www. 的域名原样返回", () => {
    expect(getWebsiteDisplayDomain("https://jp.mercari.com/")).toBe(
      "jp.mercari.com",
    );
  });

  it("没有 URL 或无法解析时返回 null", () => {
    expect(getWebsiteDisplayDomain(null)).toBeNull();
    expect(getWebsiteDisplayDomain("not a url")).toBeNull();
  });
});
