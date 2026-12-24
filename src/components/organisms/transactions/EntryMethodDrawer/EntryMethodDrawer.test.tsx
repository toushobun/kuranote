import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  createEntryCallbacks,
  renderEntryComponent,
  clickEntryButton as click,
} from "test/transactionStepFlow";
import type { TransactionEntryMethod } from "types/transactions";
import { EntryMethodDrawer } from "./EntryMethodDrawer";
function setup(
  open = true,
  currentMethod: TransactionEntryMethod = "merchant",
) {
  const props = { ...createEntryCallbacks(), currentMethod, open };
  renderEntryComponent(<EntryMethodDrawer {...props} />);
  return props;
}
describe("EntryMethodDrawer", () => {
  it("标记当前方式，即将推出的方式不可点击，不再显示标准记账", () => {
    const props = setup();
    expect(
      screen.getByRole("heading", { name: "切换记账方式" }).parentElement,
    ).toHaveAttribute("data-bottom-sheet-drag-header");
    expect(screen.getByTestId("CheckRoundedIcon")).toBeInTheDocument();
    expect(screen.queryByText("标准记账")).not.toBeInTheDocument();
    for (const name of [
      "从模板记账 即将推出",
      "从拍照记账 即将推出",
      "定时记账 即将推出",
    ]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(button);
    }
    expect(props.onMethodChange).not.toHaveBeenCalled();
  });
  it("当前方式按传入的方式打勾，再点当前方式只关闭抽屉", () => {
    const props = setup(true, "transfer");
    expect(screen.getByRole("button", { name: "账户周转" })).toContainElement(
      screen.getByTestId("CheckRoundedIcon"),
    );
    click("账户周转");
    expect(props.onMethodChange).not.toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalledOnce();
  });
  it.each([
    ["从商家记账", "merchant"],
    ["账户周转", "transfer"],
  ] as const)("选择%s时关闭抽屉并通知外部", (name, method) => {
    const props = setup(true, method === "merchant" ? "transfer" : "merchant");
    click(name);
    expect(props.onMethodChange).toHaveBeenCalledWith(method);
    expect(props.onClose).toHaveBeenCalledOnce();
  });
  it("传入 onPhotoSelect 时「从拍照记账」可选照片，选好后关闭抽屉并交出照片（#1420）", () => {
    const onPhotoSelect = vi.fn();
    const props = { ...createEntryCallbacks(), onPhotoSelect };
    renderEntryComponent(
      <EntryMethodDrawer {...props} currentMethod="merchant" open />,
    );
    const row = screen.getByRole("button", { name: "从拍照记账" });
    expect(row).not.toHaveAttribute("aria-disabled", "true");
    const input = row.querySelector<HTMLInputElement>('input[type="file"]')!;
    expect(input).toHaveAttribute("accept", "image/*");
    const file = new File(["receipt"], "receipt.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(props.onClose).toHaveBeenCalledOnce();
    expect(onPhotoSelect).toHaveBeenCalledWith(file);
    expect(props.onMethodChange).not.toHaveBeenCalled();
  });
  it("关闭按钮通知外部", () => {
    const props = setup();
    click("关闭方式选择");
    expect(props.onClose).toHaveBeenCalledOnce();
  });
  it("关闭时不显示方式选项", () => {
    setup(false);
    expect(screen.queryByText("切换记账方式")).not.toBeInTheDocument();
  });
});
