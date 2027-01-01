import { setupGuardHistoryMock } from "test/mockGuardHistory";
setupGuardHistoryMock();
import Dialog from "@mui/material/Dialog";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { translate } from "i18n/translate";
import { expectInBodyPortal } from "test/bodyPortal";
import {
  ReceiptCreationTestProviders,
  submitReceiptCreation,
} from "test/receiptCreation";
import { useReceiptCreation } from "./ReceiptCreationProvider";

function CreationLauncher() {
  const creation = useReceiptCreation();
  return (
    <Dialog fullScreen open>
      <button onClick={() => creation?.addMerchant?.(vi.fn())}>
        {translate("transactionStepFlow.flow.addMerchant")}
      </button>
      <button onClick={() => creation?.addAccount?.(vi.fn())}>
        {translate("transactionStepFlow.flow.addAccount")}
      </button>
    </Dialog>
  );
}

afterEach(cleanup);

describe("ReceiptCreationProvider", () => {
  it.each(["merchant", "account"] as const)(
    "全屏流程内新增 %s 成功后提示通过 body Portal 显示",
    async (kind) => {
      const { container } = render(<CreationLauncher />, {
        wrapper: ReceiptCreationTestProviders,
      });
      const flowDialog = screen
        .getByRole("dialog")
        .closest<HTMLElement>(".MuiDialog-root")!;
      fireEvent.click(
        screen.getByRole("button", {
          name:
            kind === "merchant"
              ? translate("transactionStepFlow.flow.addMerchant")
              : translate("transactionStepFlow.flow.addAccount"),
        }),
      );
      await submitReceiptCreation(kind, "测试新增");

      const feedback = screen.getByRole("status");
      expect(feedback).toHaveTextContent(
        kind === "merchant"
          ? translate("transactionStepFlow.flow.merchantCreated", {
              name: "测试新增",
            })
          : translate("transactionStepFlow.flow.accountCreated", {
              name: "测试新增",
            }),
      );
      expectInBodyPortal(feedback, ".MuiSnackbar-root", container, flowDialog);
      expect(flowDialog).toBeInTheDocument();
    },
  );
});
