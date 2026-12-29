import { setupGuardHistoryMock } from "test/mockGuardHistory";
setupGuardHistoryMock();
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PickerColumnsProvider } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import type { PickerColumnsActionState } from "types/user";
import { flowFixture } from "test/mocks/transactionStepFlow";
import { ReceiptCreationTestProviders } from "test/receiptCreation";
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
  it("每行个数、推荐显示数量按账户单独保存", () => {
    const action =
      vi.fn<
        (
          state: PickerColumnsActionState,
          data: FormData,
        ) => Promise<PickerColumnsActionState>
      >();
    action.mockResolvedValue({});
    render(
      <PickerColumnsProvider updateAction={action}>
        {drawer()}
      </PickerColumnsProvider>,
      { wrapper: ReceiptCreationTestProviders },
    );
    fireEvent.click(screen.getByRole("button", { name: "设置" }));
    fireEvent.keyDown(screen.getByRole("slider", { name: "每行显示" }), {
      key: "Home",
    });
    const data = action.mock.calls[0][1];
    expect(data.get("picker")).toBe("account");
    expect(data.get("columns")).toBe("3");
    fireEvent.keyDown(screen.getByRole("slider", { name: "推荐账户显示" }), {
      key: "ArrowRight",
    });
    const countData = action.mock.calls[1][1];
    expect(countData.get("picker")).toBe("account");
    expect(countData.get("frequentCount")).toBe("4");
    expect(countData.get("columns")).toBeNull();
  });

  it("设置菜单只有管理账户（新增在管理页），打开后叠在抽屉上，关闭后刷新", () => {
    render(drawer({ onAddAccount: vi.fn() }), {
      wrapper: ReceiptCreationTestProviders,
    });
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
