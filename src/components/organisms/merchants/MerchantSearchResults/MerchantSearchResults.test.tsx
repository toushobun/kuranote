import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  createMerchantAliasRow,
  createMerchantRow,
  createMerchantTagRow,
} from "test/mocks/merchants";

import { UserThemeProvider } from "theme/UserThemeProvider";

import { MerchantSearchResults } from "./MerchantSearchResults";

const dining = createMerchantTagRow({ name: "餐饮" });
const cafe = createMerchantTagRow({ id: "tag-cafe", name: "咖啡" });
const merchants = [
  createMerchantRow({
    aliases: [createMerchantAliasRow({ alias: "マクドナルド" })],
    display_name: "麦当劳",
    id: "m-1",
    name: "麦当劳",
    tags: [dining, cafe],
  }),
  createMerchantRow({
    display_name: "小麦の郷",
    id: "m-2",
    name: "小麦の郷",
    note: "周末面包",
  }),
  createMerchantRow({ display_name: "吉野家", id: "m-3", name: "吉野家" }),
];

describe("MerchantSearchResults", () => {
  it("平铺命中的商家，小字写分类；没有分类写「其他」", () => {
    render(
      <MerchantSearchResults
        canManageMerchants
        keyword="麦"
        merchants={merchants}
      />,
    );

    expect(screen.getByText("餐饮、咖啡")).toBeInTheDocument();
    expect(screen.getByText("其他")).toBeInTheDocument();
    expect(screen.queryByText("吉野家")).not.toBeInTheDocument();
  });

  it("命中别名或备注时在分类后面说明", () => {
    const { rerender } = render(
      <MerchantSearchResults
        canManageMerchants
        keyword="マク"
        merchants={merchants}
      />,
    );
    expect(
      screen.getByText("餐饮、咖啡 · 别名：マクドナルド"),
    ).toBeInTheDocument();

    rerender(
      <MerchantSearchResults
        canManageMerchants
        keyword="面包"
        merchants={merchants}
      />,
    );
    expect(screen.getByText("其他 · 备注：周末面包")).toBeInTheDocument();
  });

  it("没有结果时显示搜索空状态", () => {
    render(
      <MerchantSearchResults
        canManageMerchants
        keyword=" 不存在 "
        merchants={merchants}
      />,
      { wrapper: UserThemeProvider },
    );

    expect(screen.getByText("没有找到匹配的商家")).toBeInTheDocument();
    expect(
      screen.getByText("没有找到与“不存在”匹配的名称、别名或备注。"),
    ).toBeInTheDocument();
  });
});
