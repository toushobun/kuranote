import { setupGuardHistoryMock } from "test/mockGuardHistory";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import { describeUnsavedFormPage } from "test/unsavedFormPage";
setupGuardHistoryMock();
vi.mock("next/navigation", () => import("test/mocks/navigation"));
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { BalanceAdjustmentEditForm } from "./BalanceAdjustmentEditForm";
import type {
  BalanceAdjustmentEditInitialValues,
  TransactionEditRestriction,
} from "internal/transaction";
import { transactionEditRestrictionMessages } from "utils/transactionMessages";
import type {
  TransactionActionState,
  TransactionStateAction,
} from "types/transactions";
import { recordMetaFixture } from "test/mocks/transactionRecordMeta";
const initialValues: BalanceAdjustmentEditInitialValues = {
  type: "balance_adjustment",
  accountId: "account",
  accountName: "现金",
  currency: "JPY",
  signedDelta: "-2500",
  transactionRecordId: "record",
  transactionAt: "2026-09-14T00:00:00",
  note: "盘点",
  accountArchived: false,
};
afterEach(cleanup);
// 备注在小票上点开底部抽屉编辑，点「完成」写回。
// 上一次的抽屉可能还在关闭动画中（其余内容暂时 aria-hidden），所以包含隐藏元素查找。
function editNote(value: string) {
  fireEvent.click(
    screen.getByRole("button", { name: /^修改备注：/, hidden: true }),
  );
  fireEvent.change(screen.getByRole("textbox", { name: "备注" }), {
    target: { value },
  });
  fireEvent.click(screen.getByRole("button", { name: "完成" }));
}
function setup(
  archived = false,
  {
    canDelete = true,
    editRestriction = null,
    deleteAction = vi.fn(async () => ({})),
  }: {
    canDelete?: boolean;
    editRestriction?: TransactionEditRestriction | null;
    deleteAction?: TransactionStateAction;
  } = {},
) {
  const action = vi.fn(async () => ({}));
  render(
    <ConfirmDialogTestProviders>
      <BalanceAdjustmentEditForm
        initialValues={{ ...initialValues, accountArchived: archived }}
        action={action}
        canDelete={canDelete}
        deleteAction={deleteAction}
        editRestriction={editRestriction}
        recordMeta={recordMetaFixture}
      />
    </ConfirmDialogTestProviders>,
  );
  return { action, deleteAction };
}
describe("BalanceAdjustmentEditForm", () => {
  it("小票显示账户、减少标签与调整金额，账户和金额不能点，保存只提交时间备注", async () => {
    const { action } = setup();
    expect(
      screen.getByText("现金", { selector: "[aria-hidden]" }),
    ).toBeVisible();
    expect(screen.getByText("余额调整 · 减少")).toBeInTheDocument();
    expect(screen.getByText("-¥2,500")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^修改调整金额/ })).toBeNull();
    expect(screen.queryByRole("link", { name: "返回" })).toBeNull();
    editNote("新备注");
    fireEvent.click(
      screen.getByRole("button", { name: "保存修改", hidden: true }),
    );
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    const form = (action.mock.calls[0] as unknown as [unknown, FormData])[1];
    expect(form.get("note")).toBe("新备注");
    expect(form.has("accountId")).toBe(false);
    expect(form.has("signedDelta")).toBe(false);
  });
  it("复用共享的日期时间选择器修改交易时间，提交组合后的值", async () => {
    const { action } = setup();
    fireEvent.click(screen.getByRole("button", { name: /^修改时间：/ }));
    fireEvent.click(
      await screen.findByRole("button", { name: "2026年9月20日" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "完成" }));
    await waitFor(() =>
      expect(screen.queryByRole("grid", { name: "记账日期" })).toBeNull(),
    );
    fireEvent.click(screen.getByRole("button", { name: "保存修改" }));
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    const form = (action.mock.calls[0] as unknown as [unknown, FormData])[1];
    expect(form.get("transactionAt")).toBe("2026-09-20T00:00:00");
  });
  it("删除须二次确认，取消不提交", async () => {
    const { deleteAction } = setup();
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    expect(screen.getByText("删除后账户余额会恢复。")).toBeInTheDocument();
    expect(deleteAction).not.toHaveBeenCalled();
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "取消" }),
    );
    expect(deleteAction).not.toHaveBeenCalled();
  });
  it("余额调整确认删除后确认弹窗不关闭并显示删除中", async () => {
    let complete!: (state: TransactionActionState) => void;
    const deleteAction = vi.fn(
      () =>
        new Promise<TransactionActionState>((done) => {
          complete = done;
        }),
    );
    setup(false, { deleteAction });
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "删除",
      }),
    );
    await waitFor(() => expect(deleteAction).toHaveBeenCalledOnce());
    const dialog = screen.getByRole("dialog");
    const button = within(dialog).getByRole("button", { name: "删除中…" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(within(dialog).getByRole("button", { name: "取消" })).toBeDisabled();
    await act(async () => complete({}));
  });

  it("余额调整删除失败时留在确认弹窗内显示错误", async () => {
    const deleteAction = vi.fn(async () => ({
      error: "该账户已删除，无法撤销余额调整",
      errorKey: "delete-error-1",
    }));
    setup(false, { deleteAction });
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "删除" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "该账户已删除，无法撤销余额调整",
    );
  });

  it("无修改权限时显示只读详情：提示原因，没有铅笔、保存和删除", () => {
    const { action } = setup(false, {
      canDelete: false,
      editRestriction: "permission",
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      transactionEditRestrictionMessages.permission,
    );
    expect(screen.getByText("盘点")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^修改/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "保存修改" })).toBeNull();
    expect(screen.queryByRole("button", { name: "删除" })).toBeNull();
    expect(action).not.toHaveBeenCalled();
  });
  it("小票最下方显示记录人与修改人（#712）", () => {
    setup();
    expect(screen.getByLabelText("记录人与修改记录")).toHaveTextContent(
      "记录鄧淞文2026/10/29 12:20修改小布2026/12/25 09:12",
    );
  });
  it("归档账户禁止删除但允许保存", () => {
    setup(true);
    expect(
      screen.getByText("该账户已删除，无法撤销余额调整"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "删除" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "保存修改" })).toBeEnabled();
  });
});

describeUnsavedFormPage({
  render: () => {
    setup();
  },
  change: () => editNote("修改盘点"),
  restore: () => editNote(initialValues.note),
});
