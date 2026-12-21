import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createMerchantMergeOptions } from "@/test/mocks/merchants";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import { appZIndex } from "theme/zIndex";
import type { MerchantMergeOptionsLoadAction } from "types/merchants";

import { MerchantMergeSection } from "./MerchantMergeSection";

afterEach(cleanup);

const source = {
  displayName: "西松屋1",
  iconUrl: null,
  id: "00000000-0000-4000-8000-000000001001",
  name: "西松屋1",
};

function renderSection(
  loadOptionsAction: MerchantMergeOptionsLoadAction = async () => ({
    mergeOptions: createMerchantMergeOptions(),
  }),
) {
  const mergeAction = vi.fn<(formData: FormData) => void>();
  render(
    <ConfirmDialogTestProviders>
      <MerchantMergeSection
        loadOptionsAction={loadOptionsAction}
        mergeAction={mergeAction}
        mergePending={false}
        mergeState={{}}
        source={source}
      />
    </ConfirmDialogTestProviders>,
  );
  return { mergeAction };
}

async function openPicker() {
  fireEvent.click(screen.getByRole("button", { name: /合并到其他商家/ }));
  return screen.findByRole("button", { name: /^西松屋38 笔记录/ });
}

describe("MerchantMergeSection #1237", () => {
  it("打开时读取候选，写法相近的标出提示", async () => {
    const load = vi.fn<MerchantMergeOptionsLoadAction>(async () => ({
      mergeOptions: createMerchantMergeOptions(),
    }));
    renderSection(load);
    const similar = await openPicker();
    expect(load).toHaveBeenCalledWith(source.id);
    expect(similar).toHaveTextContent("38 笔记录 · 写法相近");
    expect(
      screen.getByText("选一个商家，「西松屋1」的记录会和它合在一起。"),
    ).toBeInTheDocument();
  });

  it("搜索可匹配别名", async () => {
    renderSection();
    await openPicker();
    fireEvent.change(screen.getByRole("textbox", { name: "搜索商家" }), {
      target: { value: "eleven" },
    });
    expect(
      screen.getByRole("button", { name: /セブンイレブン/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /西友/ })).toBeNull();
  });

  it("确认时可选合并后名称，提交两边商家与名称", async () => {
    const { mergeAction } = renderSection();
    fireEvent.click(await openPicker());

    const dialog = (await screen.findByText("合并后的名称")).closest(
      ".MuiDrawer-paper",
    ) as HTMLElement;
    expect(
      within(dialog).getByText(
        "「西松屋1」的 12 笔记录会改到「西松屋」，合计 50 笔",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "「西松屋1」会作为别名保留，搜索和导入时还能认出",
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("radio", { name: "西松屋" })).toBeChecked();

    fireEvent.click(within(dialog).getByRole("radio", { name: "西松屋1" }));
    expect(
      within(dialog).getByText(
        "「西松屋」会作为别名保留，搜索和导入时还能认出",
      ),
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "合并" }));
    await waitFor(() => expect(mergeAction).toHaveBeenCalledTimes(1));
    const formData = mergeAction.mock.calls[0]![0];
    expect(formData.get("merchantId")).toBe(source.id);
    expect(formData.get("targetMerchantId")).toBe(
      "00000000-0000-4000-8000-000000001002",
    );
    expect(formData.get("name")).toBe("西松屋1");
  });

  it("可从预设选，确认后提交预设 key，按钮为「添加并合并」 #1250", async () => {
    const { mergeAction } = renderSection();
    await openPicker();
    expect(screen.getByText("与哪个商家合并")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "从预设选" }));
    const preset = screen.getByRole("button", { name: /^西松屋/ });
    expect(preset).toHaveTextContent("购物订阅 · 日本 · 写法相近");
    expect(screen.getByRole("button", { name: /优衣库/ })).toHaveTextContent(
      "购物订阅 · 日本、中国",
    );
    fireEvent.change(screen.getByRole("textbox", { name: "搜索预设商家" }), {
      target: { value: "ユニクロ" },
    });
    expect(screen.queryByRole("button", { name: /^西松屋/ })).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: "搜索预设商家" }), {
      target: { value: "" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^西松屋/ }));
    const dialog = (await screen.findByText("合并后的名称")).closest(
      ".MuiDrawer-paper",
    ) as HTMLElement;
    expect(
      within(dialog).getByText("预设商家 · 将添加到账本"),
    ).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "添加并合并" }));
    await waitFor(() => expect(mergeAction).toHaveBeenCalledTimes(1));
    const formData = mergeAction.mock.calls[0]![0];
    expect(formData.get("merchantId")).toBe(source.id);
    expect(formData.get("presetKey")).toBe("nishimatsuya");
    expect(formData.get("targetMerchantId")).toBeNull();
    expect(formData.get("name")).toBe("西松屋");
  });

  it("抽屉盖在固定底部导航栏之上，最后一行不被挡住", async () => {
    renderSection();
    await openPicker();
    const drawer = screen
      .getByText("与哪个商家合并")
      .closest(".MuiDrawer-root") as HTMLElement;
    expect(drawer).toHaveStyle({ zIndex: String(appZIndex.bottomSheet) });
    expect(appZIndex.bottomSheet).toBeGreaterThan(appZIndex.bottomNavigation);
  });

  it("读取失败时关闭抽屉并提示", async () => {
    renderSection(async () => ({ error: "商家列表读取失败，请稍后重试。" }));
    fireEvent.click(screen.getByRole("button", { name: /合并到其他商家/ }));
    expect(
      await screen.findByText("商家列表读取失败，请稍后重试。"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "搜索商家" })).toBeNull();
  });
});
