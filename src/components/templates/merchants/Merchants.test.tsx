import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createMerchantAliasRow,
  createMerchantRow,
  createMerchantTagRow,
} from "@/test/mocks/merchants";

import { ConfirmDialogTestProviders } from "@/test/ConfirmDialogTestProviders";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { hasUseClientDirective } from "test/clientBoundary";

import { createMerchantPresetOptions } from "test/mocks/merchantPresets";

import { UserThemeProvider } from "theme/UserThemeProvider";

import { MerchantsTemplate } from "./Merchants";

vi.mock("molecules/ui/OperationFeedbackDialogs", { spy: true });

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

const tagAction = async () => ({});
const reorderAction = async () => ({});

const baseProps = {
  loadPresetsAction: async () => ({ options: createMerchantPresetOptions() }),
  addPresetsAction: async () => ({}),
  archiveAction: tagAction,
  createAction: tagAction,
  ledgerId: "ledger-1",
  merchants: [createMerchantRow()],
  reorderAction,
  tags: [],
  updateAction: tagAction,
};

function querySuccessFeedback() {
  return (
    screen
      .queryAllByRole("status")
      .find((status) =>
        within(status).queryByRole("button", { name: "关闭" }),
      ) ?? null
  );
}

describe("MerchantsTemplate", () => {
  it.each([
    ["created", "保存成功"],
    ["updated", "保存成功"],
    ["archived", "删除成功"],
  ] as const)(
    "操作后返回列表显示对应成功提示，关闭时清除结果参数并保留筛选：%s",
    async (result, title) => {
      window.history.replaceState(
        null,
        "",
        `/merchants?result=${result}&q=LIFE#list`,
      );
      const { unmount } = render(
        <MerchantsTemplate {...baseProps} saveResult={result} />,
      );

      expect(querySuccessFeedback()).toHaveTextContent(title);
      fireEvent.click(screen.getByRole("button", { name: "关闭" }));
      expect(replace).toHaveBeenCalledWith("/merchants?q=LIFE#list", {
        scroll: false,
      });
      await waitFor(() => expect(querySuccessFeedback()).toBeNull());

      unmount();
      window.history.replaceState(null, "", "/merchants?q=LIFE#list");
      render(<MerchantsTemplate {...baseProps} />);
      expect(querySuccessFeedback()).toBeNull();
    },
  );

  it("普通进入列表时不显示保存成功提示", () => {
    render(<MerchantsTemplate {...baseProps} />);
    expect(querySuccessFeedback()).toBeNull();
  });

  it("声明客户端边界以支持 MUI Link 组件", () => {
    expect(
      hasUseClientDirective("src/components/templates/merchants/Merchants.tsx"),
    ).toBe(true);
  });

  it("保存成功提示向上偏移避开底部导航栏", () => {
    render(<MerchantsTemplate {...baseProps} saveResult="created" />);

    expect(querySuccessFeedback()).toHaveTextContent("保存成功");
    expect(SuccessFeedbackDialog).toHaveBeenCalledWith(
      expect.objectContaining({
        bottomOffset: "calc(calc(90px + env(safe-area-inset-bottom)) + 8px)",
        open: true,
        title: "保存成功",
      }),
      undefined,
    );
  });

  it("显示紧凑页面标题和独立新增入口", () => {
    const { container } = render(<MerchantsTemplate {...baseProps} />);

    expect(
      within(container).getByRole("heading", { name: "商家管理" }),
    ).toBeInTheDocument();
    expect(within(container).queryByText(/当前账本/)).not.toBeInTheDocument();
    const createLink = within(container).getByRole("button", {
      name: "新增商家",
    });

    expect(createLink).not.toHaveAttribute("href");
    expect(createLink).toHaveClass("MuiButton-sizeSmall");
    expect(
      Number.parseFloat(getComputedStyle(createLink).borderRadius),
    ).toBeGreaterThan(100);
    expect(
      within(container).getByTestId("settings-page-background"),
    ).toBeInTheDocument();
  });

  it("空状态不与搜索区同屏显示", () => {
    const { container } = render(
      <MerchantsTemplate {...baseProps} merchants={[]} />,
      { wrapper: UserThemeProvider },
    );

    expect(within(container).getByText("还没有商家")).toBeInTheDocument();
    expect(
      within(container).queryByLabelText("搜索商家"),
    ).not.toBeInTheDocument();
  });

  it("没有搜索词时按分类分组显示，没有分类的商家归入「其他」", () => {
    const tag = createMerchantTagRow();
    render(
      <MerchantsTemplate
        {...baseProps}
        merchants={[
          createMerchantRow({ tags: [tag] }),
          createMerchantRow({
            display_name: "Amazon",
            id: "00000000-0000-4000-8000-000000001002",
            name: "Amazon",
          }),
        ]}
        tags={[tag]}
      />,
    );

    expect(screen.getByRole("button", { name: "展开超市" })).toHaveTextContent(
      "1 个商家",
    );
    expect(screen.getByRole("button", { name: "展开其他" })).toHaveTextContent(
      "1 个商家",
    );
    expect(
      screen.queryByTestId("merchant-search-results"),
    ).not.toBeInTheDocument();
  });

  it("输入搜索词后不分组，平铺显示命中名称、别名或备注的商家", async () => {
    const tag = createMerchantTagRow();
    render(
      <MerchantsTemplate
        {...baseProps}
        merchants={[
          createMerchantRow({
            aliases: [createMerchantAliasRow({ alias: "来福" })],
            tags: [tag],
          }),
          createMerchantRow({
            display_name: "Amazon",
            id: "00000000-0000-4000-8000-000000001002",
            name: "Amazon",
          }),
        ]}
        tags={[tag]}
      />,
    );

    fireEvent.change(screen.getByLabelText("搜索商家"), {
      target: { value: "来福" },
    });

    const results = await screen.findByTestId("merchant-search-results");
    expect(within(results).getByText("LIFE超市")).toBeInTheDocument();
    expect(within(results).getByText("超市 · 别名：来福")).toBeInTheDocument();
    expect(within(results).queryByText("Amazon")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "展开超市" }),
    ).not.toBeInTheDocument();
  });

  it("搜索词写进网址，点进商家的链接带着回到搜索结果的返回目标", async () => {
    const tag = createMerchantTagRow();
    const merchant = createMerchantRow({ tags: [tag] });
    render(
      <MerchantsTemplate {...baseProps} merchants={[merchant]} tags={[tag]} />,
    );

    fireEvent.change(screen.getByLabelText("搜索商家"), {
      target: { value: "LIFE" },
    });

    const results = await screen.findByTestId("merchant-search-results");
    expect(window.location.search).toBe("?q=LIFE");
    const returnTo = encodeURIComponent("/merchants?q=LIFE");
    expect(
      within(results).getByRole("link", { name: "LIFE超市的消费详情" }),
    ).toHaveAttribute("href", `/merchants/${merchant.id}?returnTo=${returnTo}`);
    expect(
      within(results).getByRole("link", { name: "编辑LIFE超市" }),
    ).toHaveAttribute(
      "href",
      `/merchants/${merchant.id}/edit?returnTo=${returnTo}`,
    );
  });

  it("从商家返回时按网址里的搜索词显示刚才的搜索结果", () => {
    window.history.replaceState(null, "", "/merchants?q=LIFE");
    const tag = createMerchantTagRow();
    render(
      <MerchantsTemplate
        {...baseProps}
        merchants={[createMerchantRow({ tags: [tag] })]}
        tags={[tag]}
      />,
    );

    expect(screen.getByLabelText("搜索商家")).toHaveValue("LIFE");
    expect(screen.getByTestId("merchant-search-results")).toBeInTheDocument();
  });

  it("往下滚过之后输入搜索词，回到顶部从第一条结果看起", async () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    vi.stubGlobal("scrollY", 600);
    const tag = createMerchantTagRow();
    render(
      <MerchantsTemplate
        {...baseProps}
        merchants={[createMerchantRow({ tags: [tag] })]}
        tags={[tag]}
      />,
    );
    scrollTo.mockClear();

    fireEvent.change(screen.getByLabelText("搜索商家"), {
      target: { value: "LIFE" },
    });

    await screen.findByTestId("merchant-search-results");
    expect(scrollTo).toHaveBeenCalledWith({
      behavior: "instant",
      left: 0,
      top: 0,
    });
    vi.unstubAllGlobals();
  });

  it("清空搜索词后回到分组列表", async () => {
    const tag = createMerchantTagRow();
    render(
      <MerchantsTemplate
        {...baseProps}
        merchants={[createMerchantRow({ tags: [tag] })]}
        tags={[tag]}
      />,
    );
    const search = screen.getByLabelText("搜索商家");

    fireEvent.change(search, { target: { value: "LIFE" } });
    await screen.findByTestId("merchant-search-results");
    fireEvent.change(search, { target: { value: "  " } });

    expect(
      await screen.findByRole("button", { name: "展开超市" }),
    ).toBeInTheDocument();
  });

  it("搜索无结果时保留搜索框并显示搜索空状态", async () => {
    render(<MerchantsTemplate {...baseProps} />, {
      wrapper: UserThemeProvider,
    });

    fireEvent.change(screen.getByLabelText("搜索商家"), {
      target: { value: "不存在" },
    });

    expect(await screen.findByText("无搜索结果")).toBeInTheDocument();
    expect(screen.getByLabelText("搜索商家")).toHaveValue("不存在");
  });

  it("没有商家但有分类时，管理员仍可在分组列表管理分类", () => {
    render(
      <MerchantsTemplate
        {...baseProps}
        merchants={[]}
        tags={[createMerchantTagRow()]}
      />,
      { wrapper: UserThemeProvider },
    );

    expect(screen.getByText("还没有商家")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "展开超市" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "新增分类" }),
    ).toBeInTheDocument();
  });
});

describe("商家管理预设入口", () => {
  it("点击新增先显示底部弹层，选择预设后才读取并打开列表", async () => {
    const loadPresetsAction = vi.fn(baseProps.loadPresetsAction);
    render(
      <MerchantsTemplate
        {...baseProps}
        loadPresetsAction={loadPresetsAction}
      />,
    );
    expect(loadPresetsAction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "新增商家" }));
    expect(loadPresetsAction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /从预设添加/ }));
    await screen.findByRole("checkbox", { name: "选择「超市」的全部商家" });
    expect(loadPresetsAction).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("dialog", { name: "从预设添加商家" }),
    ).toBeInTheDocument();
  });
  it("没有管理权限时不显示新增入口", () => {
    render(<MerchantsTemplate {...baseProps} canManageMerchants={false} />);
    expect(
      screen.queryByRole("button", { name: "新增商家" }),
    ).not.toBeInTheDocument();
  });
  it("预设新增沿用成功反馈，关闭时清除结果与计数参数", () => {
    window.history.replaceState(
      null,
      "",
      "/merchants?result=presets-added&count=2&from=home",
    );
    render(
      <MerchantsTemplate
        {...baseProps}
        saveResult="presets-added"
        presetAddedCount={2}
      />,
    );
    expect(screen.getByText("已添加 2 个商家")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(replace).toHaveBeenCalledWith("/merchants?from=home", {
      scroll: false,
    });
  });
});

describe("MerchantsTemplate 多选删除（#1327）", () => {
  const merchants = [
    createMerchantRow({ display_name: "麦当劳", id: "m-1", name: "麦当劳" }),
    createMerchantRow({ display_name: "吉野家", id: "m-2", name: "吉野家" }),
  ];

  function renderSelectable(
    deleteMerchantsAction = vi.fn().mockResolvedValue({
      summary: { deletedCount: 1, skippedCount: 1 },
    }),
    props: { canManageMerchants?: boolean } = {},
  ) {
    render(
      <ConfirmDialogTestProviders>
        <MerchantsTemplate
          {...baseProps}
          {...props}
          deleteMerchantsAction={deleteMerchantsAction}
          merchants={merchants}
        />
      </ConfirmDialogTestProviders>,
    );
    return deleteMerchantsAction;
  }

  it("搜索框右边点「选择」进入多选，删除所选商家并提示结果", async () => {
    const deleteMerchantsAction = renderSelectable();
    fireEvent.change(screen.getByRole("searchbox", { name: /搜索/ }), {
      target: { value: "麦当劳" },
    });

    fireEvent.click(await screen.findByRole("button", { name: "选择" }));
    expect(
      screen.getByRole("heading", { name: "已选 0 个商家" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "新增商家" }),
    ).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole("checkbox", { name: /麦当劳/ }));
    fireEvent.click(screen.getByRole("button", { name: "删除 1 个商家" }));
    fireEvent.click(await screen.findByRole("button", { name: "删除" }));

    await waitFor(() =>
      expect(deleteMerchantsAction).toHaveBeenCalledWith(["m-1"]),
    );
    expect(await screen.findByText("已删除 1 个商家")).toBeInTheDocument();
    expect(screen.getByText("1 个商家已经被删除")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "商家管理" }),
    ).toBeInTheDocument();
  });

  it("不能管理商家时没有「选择」", () => {
    renderSelectable(undefined, { canManageMerchants: false });

    expect(
      screen.queryByRole("button", { name: "选择" }),
    ).not.toBeInTheDocument();
  });
});
