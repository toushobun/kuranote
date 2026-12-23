import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LedgerBasicInfoDialog } from "./LedgerBasicInfoDialog";

afterEach(() => {
  cleanup();
});

describe("LedgerBasicInfoDialog", () => {
  it("修改账本名称时去掉前后空格提交，成功后关闭", async () => {
    const onSubmit = vi.fn(async () => true);
    const onClose = vi.fn();
    render(
      <LedgerBasicInfoDialog
        field="ledgerName"
        initialValue="家庭账本"
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "账本名称" });
    const save = within(dialog).getByRole("button", { name: "保存" });
    expect(save).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText("账本名称"), {
      target: { value: " 旅行 " },
    });
    fireEvent.click(save);

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith("旅行");
  });

  it("名称为空时不能保存", () => {
    render(
      <LedgerBasicInfoDialog
        field="ledgerName"
        initialValue="家庭账本"
        onClose={vi.fn()}
        onSubmit={vi.fn(async () => true)}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "账本名称" }), {
      target: { value: "   " },
    });

    expect(screen.getByRole("button", { name: "保存" })).toBeDisabled();
  });

  it("选择默认货币后提交，失败时保持打开", async () => {
    const onSubmit = vi.fn(async () => false);
    const onClose = vi.fn();
    render(
      <LedgerBasicInfoDialog
        field="baseCurrency"
        initialValue="JPY"
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "默认货币" }));
    fireEvent.click(screen.getByRole("option", { name: "USD 美元" }));
    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("USD"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "保存" })).toBeEnabled(),
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it("点取消关闭", () => {
    const onClose = vi.fn();
    render(
      <LedgerBasicInfoDialog
        field="ledgerName"
        initialValue="家庭账本"
        onClose={onClose}
        onSubmit={vi.fn(async () => true)}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
