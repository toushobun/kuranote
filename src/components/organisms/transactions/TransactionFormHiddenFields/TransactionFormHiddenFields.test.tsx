import { setupGuardHistoryMock } from "test/mockGuardHistory";
setupGuardHistoryMock();

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { pressItemAmountKey } from "test/transactionAmountDrawer";
import { describe, expect, it } from "vitest";
import { renderConfirmFlow } from "test/transactionConfirmStep";
import { renderEntryComponent } from "test/transactionStepFlow";
import {
  receiptItemsOptions,
  filledItems,
  twoPayments,
} from "test/mocks/transactionReceipt";
import { TransactionItemHiddenFields } from "./TransactionFormHiddenFields";

function submittedData() {
  return new FormData(
    screen.getByRole("button", { name: "保存记账" }).closest("form")!,
  );
}
describe("TransactionFormHiddenFields", () => {
  it("单账户提交唯一主账户和有序明细，不提交多账户字段", async () => {
    await renderConfirmFlow();
    const data = submittedData();
    expect(data.getAll("merchantId")).toEqual(["seven"]);
    expect(data.getAll("accountId")).toEqual(["paypay"]);
    expect(data.getAll("paymentAccountId")).toEqual([]);
    expect(data.getAll("itemCategoryId")).toEqual(["lunch", "storage"]);
    expect(data.getAll("itemAmount")).toEqual(["8000", "2000"]);
    expect(data.getAll("itemSpecialStatus")).toEqual(["", ""]);
    expect(data.getAll("itemManuallySettled")).toEqual(["", ""]);
    expect(data.getAll("itemNote")).toEqual(["", ""]);
    expect(data.get("transactionAt")).toMatch(/T\d{2}:\d{2}:\d{2}$/);
    expect(data.get("timeZoneOffsetMinutes")).not.toBe("");
    expect(data.get("type")).toBe("expense");
  });
  it("在金额键盘填的明细备注点「确定」后显示在小票上并随明细提交", async () => {
    await renderConfirmFlow();
    fireEvent.click(
      screen.getByRole("button", { name: "修改明细 1 金额：¥8,000" }),
    );
    fireEvent.change(screen.getByLabelText("明细备注"), {
      target: { value: "牛すき焼き重" },
    });
    pressItemAmountKey("确定");
    await waitFor(() =>
      expect(screen.queryByLabelText("金额计算器")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("牛すき焼き重")).toBeInTheDocument();
    expect(submittedData().getAll("itemNote")).toEqual(["牛すき焼き重", ""]);
  });
  it("多账户按行提交账户和金额，不再提交单账户字段", async () => {
    await renderConfirmFlow({
      itemsOptions: {
        ...receiptItemsOptions,
        initialItems: filledItems,
        initialPayments: twoPayments,
      },
    });
    const data = submittedData();
    expect(data.getAll("accountId")).toEqual([]);
    expect(data.getAll("paymentAccountId")).toEqual(["paypay", "cash"]);
    expect(data.getAll("paymentAmount")).toEqual(["7000", "3000"]);
  });
  it("共用明细字段保留特殊状态和编辑版本", () => {
    const view = renderEntryComponent(
      <form>
        <TransactionItemHiddenFields
          item={{
            id: 1,
            persistedId: "item-id",
            expectedUpdatedAt: "version",
            categoryId: "lunch",
            amount: "100",
            specialStatus: "pendingReimbursement",
          }}
        />
      </form>,
    );
    const data = new FormData(view.container.querySelector("form")!);
    expect(data.get("itemPersistedId")).toBe("item-id");
    expect(data.get("itemSpecialStatus")).toBe("pendingReimbursement");
    expect(data.get("itemManuallySettled")).toBe("");
    expect(Array.from(data.values())).toContain("version");
  });
  it.each([
    ["70", "true"],
    ["0", ""],
    [null, ""],
  ])(
    "剩余 %s 时只提交仍可操作的手动结清标记",
    (remainingAfterPreviewAmount, expected) => {
      const view = renderEntryComponent(
        <form>
          <TransactionItemHiddenFields
            item={{
              id: 2,
              categoryId: "refund",
              amount: "30",
              refundCandidate: { id: "expense-item" } as never,
              manuallySettled: true,
              remainingAfterPreviewAmount,
            }}
          />
        </form>,
      );
      const data = new FormData(view.container.querySelector("form")!);
      expect(data.get("itemManuallySettled")).toBe(expected);
    },
  );
  it.each([
    [true, false, "true"],
    [false, true, "false"],
    [true, true, ""],
  ])(
    "原支出明细开关为 %s、已保存为 %s 时提交 %s",
    (manuallySettled, savedManuallySettled, expected) => {
      const view = renderEntryComponent(
        <form>
          <TransactionItemHiddenFields
            item={{
              id: 1,
              persistedId: "expense-item",
              categoryId: "lunch",
              category: { type: "expense" } as never,
              amount: "100",
              refundedAmount: "30",
              manuallySettled,
              savedManuallySettled,
            }}
          />
        </form>,
      );
      const data = new FormData(view.container.querySelector("form")!);
      expect(data.get("itemManuallySettled")).toBe(expected);
    },
  );
});
