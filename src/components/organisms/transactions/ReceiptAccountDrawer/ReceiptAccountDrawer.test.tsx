import { setupGuardHistoryMock } from "test/mockGuardHistory";
setupGuardHistoryMock();
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PickerColumnsProvider } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import type { PickerColumnsActionState } from "types/user";
import { flowFixture } from "test/mocks/transactionStepFlow";
import {
  ReceiptCreationTestProviders,
  openPickerMenuItem,
} from "test/receiptCreation";
import {
  expectEmbeddedPageFrame,
  postEmbeddedPageClose,
} from "test/embeddedPageOverlay";
import { routerMock } from "test/mocks/navigation";
import type { AccountStepProps } from "organisms/transactions/AccountStep/AccountStep.types";
import { ReceiptAccountDrawer } from "./ReceiptAccountDrawer";

vi.mock("next/navigation", () => import("test/mocks/navigation"));

function drawer(overrides: Partial<AccountStepProps> = {}) {
  return (
    <ReceiptAccountDrawer
      open
      title="收支账户"
      accounts={flowFixture.accounts}
      onSelect={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}

describe("ReceiptAccountDrawer", () => {
  it("每行个数按账户单独保存", () => {
    const action = vi.fn(
      async (_state: PickerColumnsActionState, _data: FormData) => ({}),
    );
    render(
      <PickerColumnsProvider updateAction={action}>
        {drawer()}
      </PickerColumnsProvider>,
      { wrapper: ReceiptCreationTestProviders },
    );
    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    fireEvent.click(screen.getByRole("button", { name: "3 个" }));
    const data = action.mock.calls[0][1];
    expect(data.get("picker")).toBe("account");
    expect(data.get("columns")).toBe("3");
  });

  it("设置菜单新增账户后直接选中新账户", async () => {
    const onSelect = vi.fn();
    const created = flowFixture.accounts[2];
    const onAddAccount = vi.fn<NonNullable<AccountStepProps["onAddAccount"]>>(
      (onCreated) => void onCreated(created),
    );
    render(drawer({ onSelect, onAddAccount }), {
      wrapper: ReceiptCreationTestProviders,
    });
    openPickerMenuItem("新增账户");
    expect(onAddAccount).toHaveBeenCalledOnce();
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(created);
  });

  it("没有新增回调时设置菜单只有管理账户，打开后叠在抽屉上，关闭后刷新", () => {
    render(drawer(), { wrapper: ReceiptCreationTestProviders });
    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["管理账户"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "管理账户" }));
    const frame = expectEmbeddedPageFrame("管理账户", "/accounts");
    postEmbeddedPageClose(frame);
    expect(screen.queryByTitle("管理账户")).toBeNull();
    expect(routerMock.refresh).toHaveBeenCalled();
    expect(screen.getByRole("radiogroup", { name: "收支账户" })).toBeVisible();
  });
});
