import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import type {
  CategoryActionState,
  CategoryRecordCountsLoadAction,
} from "types/categories";

import { CategoryMergeSection } from "./CategoryMergeSection";
import {
  categoryMergeIds,
  categoryMergeRecordCounts,
  categoryMergeTree,
} from "./categoryMergeFixtures";

afterEach(cleanup);

const source = categoryMergeTree[0].children[2];

function renderSection({
  load = async () => ({ recordCounts: categoryMergeRecordCounts }),
  mergeState = {},
  mergeSource = source,
}: {
  load?: CategoryRecordCountsLoadAction;
  mergeSource?: typeof source;
  mergeState?: CategoryActionState;
} = {}) {
  const mergeAction = vi.fn<(formData: FormData) => void>();
  const view = render(
    <ConfirmDialogTestProviders>
      <CategoryMergeSection
        categories={categoryMergeTree}
        loadRecordCountsAction={load}
        mergeAction={mergeAction}
        mergePending={false}
        mergeState={mergeState}
        source={mergeSource}
      />
    </ConfirmDialogTestProviders>,
  );
  return { mergeAction, view };
}

async function openPicker() {
  fireEvent.click(screen.getByRole("button", { name: "合并到其他小分类" }));
  return screen.findByRole("button", { name: /^午餐58 笔记录/ });
}

describe("CategoryMergeSection #1257", () => {
  it("打开时读取笔数，按大分类分组列出同类型的其他小分类", async () => {
    const load = vi.fn<CategoryRecordCountsLoadAction>(async () => ({
      recordCounts: categoryMergeRecordCounts,
    }));
    renderSection({ load });
    await openPicker();

    expect(load).toHaveBeenCalledOnce();
    const dining = screen.getByRole("region", { name: "餐饮" });
    expect(within(dining).queryByRole("button", { name: /^外食/ })).toBeNull();
    expect(
      within(screen.getByRole("region", { name: "日常购物" })).getByRole(
        "button",
        { name: /电车0 笔记录/ },
      ),
    ).toBeInTheDocument();
  });

  it("名称相近的小分类排在最前面，写出所在大分类", async () => {
    renderSection({ mergeSource: categoryMergeTree[0].children[1] });
    fireEvent.click(screen.getByRole("button", { name: "合并到其他小分类" }));

    const similar = await screen.findByRole("region", { name: "名称相近" });
    const regions = screen.getAllByRole("region");
    expect(regions[0]).toBe(similar);
    expect(
      within(similar).getByRole("button", {
        name: /^午餐 2日常购物 · 17 笔记录/,
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "日常购物" })).queryByRole(
        "button",
        { name: /午餐 2/ },
      ),
    ).toBeNull();
  });

  it("确认时选保留哪一方，提交保留与被合并的小分类", async () => {
    const { mergeAction } = renderSection();
    fireEvent.click(await openPicker());

    const drawer = (await screen.findByText("合并后保留")).closest(
      ".MuiDrawer-paper",
    ) as HTMLElement;
    expect(
      within(drawer).getByText(
        "「外食」的 12 笔记录会改到「午餐」，合计 70 笔",
      ),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByRole("radio", { name: /午餐（餐饮）/ }),
    ).toBeChecked();

    fireEvent.click(
      within(drawer).getByRole("radio", { name: /外食（餐饮）/ }),
    );
    expect(
      within(drawer).getByText(
        "「午餐」的 58 笔记录会改到「外食」，合计 70 笔",
      ),
    ).toBeInTheDocument();

    fireEvent.click(within(drawer).getByRole("button", { name: "合并" }));
    await waitFor(() => expect(mergeAction).toHaveBeenCalledOnce());
    const formData = mergeAction.mock.calls[0]![0];
    expect(formData.get("keepCategoryId")).toBe(source.id);
    expect(formData.get("removeCategoryId")).toBe(categoryMergeIds.lunch);
  });

  it("读取笔数失败时关闭抽屉并显示失败原因", async () => {
    renderSection({
      load: async () => ({ error: "记录笔数读取失败，请稍后重试。" }),
    });
    fireEvent.click(screen.getByRole("button", { name: "合并到其他小分类" }));

    expect(
      await screen.findByText("记录笔数读取失败，请稍后重试。"),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("与哪个小分类合并")).toBeNull(),
    );
  });

  it("合并成功后关闭两层抽屉", async () => {
    const { view } = renderSection();
    fireEvent.click(await openPicker());
    await screen.findByText("合并后保留");

    view.rerender(
      <ConfirmDialogTestProviders>
        <CategoryMergeSection
          categories={categoryMergeTree}
          loadRecordCountsAction={async () => ({ recordCounts: {} })}
          mergeAction={vi.fn()}
          mergePending={false}
          mergeState={{ success: "合并成功" }}
          source={source}
        />
      </ConfirmDialogTestProviders>,
    );
    await waitFor(() => expect(screen.queryByText("合并后保留")).toBeNull());
  });
});
