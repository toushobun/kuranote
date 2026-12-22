import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  createEntryCallbacks,
  renderEntryComponent,
  clickEntryButton as click,
} from "test/transactionStepFlow";
import {
  flowFixture,
  merchantStepFixture,
} from "test/mocks/transactionStepFlow";
import { MerchantStep } from "./MerchantStep";
import type { MerchantStepProps } from "./MerchantStep.types";

function setup(overrides: Partial<MerchantStepProps> = {}) {
  const callbacks = createEntryCallbacks();
  const props = {
    ...merchantStepFixture,
    onSelect: callbacks.onMerchantSelect,
    onAddMerchant: callbacks.onAddMerchant,
    onAddPresets: callbacks.onAddPresets,
    ...overrides,
  };
  renderEntryComponent(<MerchantStep {...props} />);
  return props;
}
describe("MerchantStep", () => {
  it("标签段高亮时通知外部且不显示新增格", () => {
    const activeTags: (string | undefined)[] = [];
    setup({ onActiveTagChange: (tagId) => activeTags.push(tagId) });
    click("餐饮");
    expect(activeTags.at(-1)).toBe("food");
    expect(screen.queryByRole("button", { name: "新增商家" })).toBeNull();
  });
  it("打开时左栏定位到已选商家所属标签段，而不是常用", () => {
    setup({ selectedMerchantId: "coffee" });
    expect(screen.getByRole("button", { name: "餐饮" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const cells = screen.getAllByRole("button", { name: "星巴克" });
    expect(
      cells.every((cell) => cell.getAttribute("aria-pressed") === "true"),
    ).toBe(true);
  });
  it("没有标签的已选商家定位到「其他」段", () => {
    setup({ selectedMerchantId: "new" });
    expect(screen.getByRole("button", { name: "其他" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
  it("按照常用、标签顺序、其他分段并忽略空标签", () => {
    const empty = {
      ...flowFixture.merchantTags[0],
      id: "empty",
      name: "空标签",
    };
    const merchantTags = [...flowFixture.merchantTags].reverse().concat(empty);
    setup({ merchantTags });
    const sections = screen.getAllByRole("group");
    expect(sections.map((group) => group.getAttribute("aria-label"))).toEqual([
      "常用",
      "餐饮",
      "超市",
      "其他",
    ]);
    expect(screen.queryByRole("button", { name: "空标签" })).toBeNull();
  });
  it("标签列表刷新落后时仍可选择已有商家", () => {
    setup({ merchantTags: [], frequentMerchants: [] });
    expect(screen.getByRole("button", { name: "7-Eleven" })).toBeVisible();
  });
  it("已有商家但无 handler 时隐藏新增入口", () => {
    setup({ onAddMerchant: undefined });
    expect(screen.queryByRole("button", { name: "新增商家" })).toBeNull();
  });
  it("常用商家按传入顺序排列，不足八个不补占位", () => {
    setup();
    const labels = within(screen.getByRole("group", { name: "常用" }))
      .getAllByRole("button")
      .map((item) => item.querySelector(".MuiTypography-body2")?.textContent)
      .filter((label) =>
        ["7-Eleven", "LIFE超市", "星巴克"].includes(label ?? ""),
      );
    expect(labels).toEqual(["7-Eleven", "LIFE超市", "星巴克"]);
  });

  it("分类联动和搜索隐藏常用商家，只显示匹配列表", () => {
    setup();
    click("餐饮");
    expect(screen.getByRole("button", { name: "餐饮" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.change(screen.getByRole("textbox", { name: "搜索商家" }), {
      target: { value: "life" },
    });
    expect(screen.queryByText("常用商家")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "LIFE超市" })).toBeVisible();
    expect(screen.queryByText(/^(别名|正式名|备注)：/)).toBeNull();
    expect(screen.queryByText("星巴克")).not.toBeInTheDocument();
  });

  it.each([
    [" ライフ ", "别名：ライフ"],
    [" 家附近 ", "备注：家附近"],
  ])("使用关键词 %s 搜索时显示命中小字", (keyword, subtitle) => {
    setup();
    click("超市");
    fireEvent.change(screen.getByRole("textbox", { name: "搜索商家" }), {
      target: { value: keyword },
    });
    expect(screen.getByText("LIFE超市")).toBeVisible();
    expect(screen.getByText(subtitle)).toBeVisible();
    expect(screen.queryByRole("button", { name: "7-Eleven" })).toBeNull();
    expect(screen.queryByRole("button", { name: "星巴克" })).toBeNull();
  });

  it("正式名命中而显示名未命中时显示正式名", () => {
    setup({
      merchants: [
        {
          ...flowFixture.merchants[0],
          name: "ライフ",
        },
      ],
      frequentMerchants: [],
    });
    fireEvent.change(screen.getByRole("textbox", { name: "搜索商家" }), {
      target: { value: "life" },
    });
    expect(screen.getByText("ライフ")).toBeVisible();
    expect(screen.getByText("正式名：LIFE")).toBeVisible();
  });

  it("搜索不到时可通知外部新增指定商家", () => {
    const props = setup();
    fireEvent.change(screen.getByRole("textbox", { name: "搜索商家" }), {
      target: { value: "星野咖啡" },
    });
    expect(screen.getByText("没有找到“星野咖啡”")).toBeInTheDocument();
    click("新增商家“星野咖啡”");
    expect(props.onAddMerchant).toHaveBeenCalledWith("星野咖啡");
  });

  it("没有商家时提供预设和新增入口", () => {
    const props = setup({ merchants: [], frequentMerchants: [] });
    click("从预设添加");
    expect(props.onAddPresets).toHaveBeenCalledOnce();
    click("新增商家");
    expect(props.onAddMerchant).toHaveBeenCalledWith();
  });

  it("不传新增回调时不显示新增商家与从预设添加", () => {
    const { unmount } = renderEntryComponent(
      <MerchantStep
        {...merchantStepFixture}
        merchants={[]}
        frequentMerchants={[]}
        onAddMerchant={undefined}
        onAddPresets={undefined}
      />,
    );
    expect(screen.getByText("还没有商家")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    unmount();
    renderEntryComponent(
      <MerchantStep
        {...merchantStepFixture}
        onAddMerchant={undefined}
        onAddPresets={undefined}
      />,
    );
    fireEvent.change(screen.getByRole("textbox", { name: "搜索商家" }), {
      target: { value: "星野咖啡" },
    });
    expect(screen.getByText("没有找到“星野咖啡”")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /新增商家/ }),
    ).not.toBeInTheDocument();
  });

  it("常用商家直接显示传入数据，不在前端重复截取", () => {
    const merchants = Array.from({ length: 10 }, (_, index) => ({
      ...flowFixture.merchants[0],
      id: `merchant-${index}`,
      name: `商家${index}`,
      searchTexts: [{ kind: "formal" as const, text: `商家${index}` }],
    }));
    setup({
      merchants,
      frequentMerchants: merchants.map((merchant) => ({
        merchantId: merchant.id,
        recordCount: 1,
      })),
    });
    expect(
      within(screen.getByRole("group", { name: "常用" })).getAllByRole(
        "button",
      ),
    ).toHaveLength(10);
  });
  it("多标签商家出现在两个标签段，搜索时去重", () => {
    setup({
      merchants: [
        { ...flowFixture.merchants[0], tags: flowFixture.merchantTags },
      ],
      frequentMerchants: [],
    });
    expect(screen.getAllByRole("button", { name: "LIFE超市" })).toHaveLength(2);
    fireEvent.change(screen.getByRole("textbox", { name: "搜索商家" }), {
      target: { value: "life" },
    });
    expect(screen.getAllByRole("button", { name: "LIFE超市" })).toHaveLength(1);
  });
  it("点击商家时把完整商家数据通知外部", () => {
    const props = setup();
    const section = screen.getByRole("group", { name: "常用" });
    fireEvent.click(within(section).getByRole("button", { name: "7-Eleven" }));
    expect(props.onSelect).toHaveBeenCalledWith(flowFixture.merchants[1]);
  });
});
