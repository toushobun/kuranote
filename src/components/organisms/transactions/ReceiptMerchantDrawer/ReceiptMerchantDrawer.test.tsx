import { setupGuardHistoryMock } from "test/mockGuardHistory";
setupGuardHistoryMock();
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FlowMerchant } from "organisms/transactions/MerchantStep/MerchantStep.types";
import { PickerColumnsProvider } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import type { PickerColumnsActionState } from "types/user";
import { flowFixture } from "test/mocks/transactionStepFlow";
import {
  ReceiptCreationTestProviders,
  openPickerMenuItem,
  submitReceiptCreation,
  waitMerchantDrawerClosed,
} from "test/receiptCreation";
import { expectInBodyPortal } from "test/bodyPortal";
import {
  expectEmbeddedPageFrame,
  postEmbeddedPageClose,
} from "test/embeddedPageOverlay";
import { routerMock } from "test/mocks/navigation";
import { ReceiptMerchantDrawer } from "./ReceiptMerchantDrawer";

vi.mock("next/navigation", () => import("test/mocks/navigation"));
import { useReceiptMerchantPicker } from "./useReceiptMerchantPicker";

function Harness({
  onSelect,
  onAddPresets,
}: {
  onSelect: (merchant: FlowMerchant) => void;
  onAddPresets?: () => void;
}) {
  const picker = useReceiptMerchantPicker(onSelect);
  return (
    <main style={{ position: "relative", zIndex: 1 }}>
      <button onClick={picker.openPicker}>换商家</button>
      <ReceiptMerchantDrawer
        merchants={flowFixture.merchants}
        merchantTags={flowFixture.merchantTags}
        frequentMerchants={flowFixture.frequentMerchants}
        picker={picker}
        onAddPresets={onAddPresets}
      />
    </main>
  );
}

function setup(onAddPresets?: () => void) {
  const onSelect = vi.fn();
  const view = render(
    <Harness onSelect={onSelect} onAddPresets={onAddPresets} />,
    { wrapper: ReceiptCreationTestProviders },
  );
  fireEvent.click(screen.getByRole("button", { name: "换商家" }));
  return { ...view, onSelect };
}

describe("ReceiptMerchantDrawer", () => {
  it("菜单切换列数立即生效，Action 失败后恢复", async () => {
    let finish!: (state: PickerColumnsActionState) => void;
    const action = vi.fn(
      (_state: PickerColumnsActionState, _data: FormData) =>
        new Promise<PickerColumnsActionState>((resolve) => {
          finish = resolve;
        }),
    );
    render(
      <PickerColumnsProvider updateAction={action}>
        <Harness onSelect={vi.fn()} />
      </PickerColumnsProvider>,
      { wrapper: ReceiptCreationTestProviders },
    );
    fireEvent.click(screen.getByRole("button", { name: "换商家" }));
    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    const three = screen.getByRole("button", { name: "3 个" });
    const four = screen.getByRole("button", { name: "4 个" });
    expect(four).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(three);
    expect(three).toHaveAttribute("aria-pressed", "true");
    const data = action.mock.calls[0][1];
    expect(data.get("picker")).toBe("merchant");
    expect(data.get("columns")).toBe("3");
    finish({ error: "测试保存失败" });
    await screen.findByText("测试保存失败");
    expect(four).toHaveAttribute("aria-pressed", "true");
  });

  it("设置菜单从预设添加使用原入口", () => {
    const onAddPresets = vi.fn();
    setup(onAddPresets);
    openPickerMenuItem("从预设添加");
    expect(onAddPresets).toHaveBeenCalledOnce();
  });

  it("设置菜单管理商家在抽屉上叠开商家管理页，关闭后回到抽屉并刷新", () => {
    setup();
    openPickerMenuItem("管理商家");
    const frame = expectEmbeddedPageFrame("管理商家", "/merchants");
    postEmbeddedPageClose(frame);
    expect(screen.queryByTitle("管理商家")).toBeNull();
    expect(routerMock.refresh).toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "选择商家" })).toBeVisible();
  });

  it("抽屉通过 body Portal 打开，取消不选择商家，选中后关闭", async () => {
    const { container, onSelect } = setup();
    expectInBodyPortal(
      screen.getByRole("heading", { name: "选择商家" }),
      ".MuiDrawer-root",
      container,
    );
    fireEvent.click(screen.getByRole("button", { name: "关闭选择商家编辑" }));
    await waitMerchantDrawerClosed();
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "换商家" }));
    fireEvent.click(screen.getAllByRole("button", { name: "LIFE超市" })[0]);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(flowFixture.merchants[0]);
    await waitMerchantDrawerClosed();
  });

  it("标签分段新增商家会预填标签，保存后沿用同一个选择路径", async () => {
    const { onSelect } = setup();
    openPickerMenuItem("新增商家", "餐饮");
    const name = await screen.findByLabelText(/商家名称/);
    expect(new FormData(name.closest("form")!).getAll("tagIds")).toEqual([
      "food",
    ]);
    await submitReceiptCreation("merchant", "新商家");
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ tags: [flowFixture.merchantTags[0]] }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "完成" }));
    await waitMerchantDrawerClosed();
  });

  it("新增弹层通过 Portal 打开，取消恢复搜索，保存自动选中且成功提示在最上层", async () => {
    const { container, onSelect } = setup();
    fireEvent.change(screen.getByRole("textbox", { name: "搜索商家" }), {
      target: { value: "新商家" },
    });
    fireEvent.click(screen.getByRole("button", { name: "新增商家“新商家”" }));
    const dialog = await screen.findByRole("dialog", { name: /新增商家/ });
    expectInBodyPortal(dialog, ".MuiDialog-root", container);
    expect(await screen.findByLabelText(/商家名称/)).toHaveValue("新商家");
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    expect(
      await screen.findByRole("textbox", { name: "搜索商家" }),
    ).toHaveValue("新商家");
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "新增商家“新商家”" }));
    const feedback = await submitReceiptCreation("merchant", "新商家");
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onSelect.mock.calls[0][0]).toMatchObject({
      id: "new-merchant",
      name: "新商家",
    });
    expectInBodyPortal(feedback, ".MuiSnackbar-root", container);
    fireEvent.click(await screen.findByRole("button", { name: "完成" }));
    await waitMerchantDrawerClosed();
  });
});
