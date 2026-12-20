import { describe, expect, it } from "vitest";

import {
  buildMergedMerchantNames,
  groupSimilarSuishoujiMerchants,
  listSuishoujiMerchantMerges,
  resolveSuishoujiMerchantNames,
} from "internal/dataImport/util/suishouji/groupSimilarMerchants";

describe("resolveSuishoujiMerchantNames", () => {
  it("商家栏与采用的备注商家；没采用的为空", () => {
    expect(
      resolveSuishoujiMerchantNames(
        [
          { kind: "column", merchantName: "711" },
          { groupKey: "肯德基", kind: "note", restNote: "" },
          { groupKey: "拉面", kind: "note", restNote: "" },
          { kind: "none" },
        ],
        new Map([["肯德基", "肯德基"]]),
      ),
    ).toEqual(["711", "肯德基", "", ""]);
  });
});

describe("groupSimilarSuishoujiMerchants", () => {
  it("末尾数字、全角半角、大小写不同的写法分为一组，账本已有的排前面", () => {
    expect(
      groupSimilarSuishoujiMerchants(
        [
          "西松屋1",
          "西松屋1",
          "西松屋",
          "ＬＡＷＳＯＮ",
          "Lawson",
          "lawson",
          "西友",
        ],
        ["西松屋", "LAWSON"],
      ),
    ).toEqual([
      {
        key: "西松屋",
        names: [
          { existing: true, name: "西松屋", rowCount: 1 },
          { existing: false, name: "西松屋1", rowCount: 2 },
        ],
      },
      {
        key: "lawson",
        names: [
          { existing: true, name: "LAWSON", rowCount: 2 },
          { existing: false, name: "ＬＡＷＳＯＮ", rowCount: 1 },
        ],
      },
    ]);
  });

  it("只在账本里的相近写法也列进组；文件写法都已在账本里时不需要决定", () => {
    expect(groupSimilarSuishoujiMerchants(["西松屋1"], ["西松屋"])).toEqual([
      {
        key: "西松屋",
        names: [
          { existing: true, name: "西松屋", rowCount: 0 },
          { existing: false, name: "西松屋1", rowCount: 1 },
        ],
      },
    ]);
    expect(
      groupSimilarSuishoujiMerchants(["西松屋"], ["西松屋", "西松屋1"]),
    ).toEqual([]);
  });
});

describe("buildMergedMerchantNames / listSuishoujiMerchantMerges", () => {
  const groups = groupSimilarSuishoujiMerchants(
    ["西松屋1", "西松屋2", "鹤桥商店街", "鹤桥商店街1"],
    ["西松屋"],
  );

  it("只处理勾选的组，其他写法存别名（账本里已有的写法除外）", () => {
    const selections = new Map([["西松屋", "西松屋1"]]);
    expect(buildMergedMerchantNames(groups, selections)).toEqual(
      new Map([
        ["西松屋", "西松屋1"],
        ["西松屋1", "西松屋1"],
        ["西松屋2", "西松屋1"],
      ]),
    );
    expect(listSuishoujiMerchantMerges(groups, selections)).toEqual([
      { aliases: ["西松屋2"], name: "西松屋1" },
    ]);
  });
});
