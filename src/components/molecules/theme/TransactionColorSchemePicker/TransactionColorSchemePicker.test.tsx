import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { userErrorMessages } from "internal/user";
import { UserThemeProvider } from "theme/UserThemeProvider";
import type { TransactionColorSchemeAction } from "types/user";

import { TransactionColorSchemePicker } from "./TransactionColorSchemePicker";

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute("style");
});

function renderPicker(
  action: TransactionColorSchemeAction,
  initialTransactionColorScheme:
    | "expense_green_income_red"
    | "expense_red_income_green" = "expense_green_income_red",
) {
  return render(
    <UserThemeProvider
      initialTransactionColorScheme={initialTransactionColorScheme}
    >
      <TransactionColorSchemePicker action={action} />
    </UserThemeProvider>,
  );
}

describe("TransactionColorSchemePicker", () => {
  it("显示两个互斥预设并标记服务端初值", () => {
    renderPicker(vi.fn());

    expect(
      screen.getByRole("button", { name: /支出绿 \/ 收入红/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: /支出红 \/ 收入绿/ }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("点击后立即切换配色并写库，成功不弹窗", async () => {
    const action = vi.fn<TransactionColorSchemeAction>(
      async (_state, formData) => ({
        success: "收支配色方案已保存。",
        transactionColorScheme: formData.get(
          "transactionColorScheme",
        ) as "expense_red_income_green",
      }),
    );
    renderPicker(action);

    fireEvent.click(screen.getByRole("button", { name: /支出红 \/ 收入绿/ }));

    expect(
      screen.getByRole("button", { name: /支出红 \/ 收入绿/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      document.documentElement.style.getPropertyValue(
        "--user-theme-negative-amount",
      ),
    ).toBe("#E8547A");
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(action.mock.calls[0][1].get("transactionColorScheme")).toBe(
      "expense_red_income_green",
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("保存中在刚点击的方案上显示小转圈，其他方案不变灰也不响应", async () => {
    let finishSaving: (() => void) | undefined;
    const action = vi.fn<TransactionColorSchemeAction>(
      () =>
        new Promise((resolve) => {
          finishSaving = () =>
            resolve({ transactionColorScheme: "expense_red_income_green" });
        }),
    );
    renderPicker(action);

    const target = screen.getByRole("button", { name: /支出红 \/ 收入绿/ });
    const other = screen.getByRole("button", { name: /支出绿 \/ 收入红/ });
    fireEvent.click(target);

    expect(await within(target).findByTestId("pending-spinner")).toBeVisible();
    expect(other).not.toBeDisabled();
    fireEvent.click(other);
    expect(action).toHaveBeenCalledOnce();
    expect(target).toHaveAttribute("aria-pressed", "true");

    await act(async () => {
      finishSaving?.();
    });
  });

  it("保存失败时回到原选择并显示安全错误", async () => {
    const action = vi.fn<TransactionColorSchemeAction>(async () => ({
      error: userErrorMessages.transactionColorSchemeUpdateFailed,
      errorKey: "error-1",
    }));
    renderPicker(action);

    fireEvent.click(screen.getByRole("button", { name: /支出红 \/ 收入绿/ }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        userErrorMessages.transactionColorSchemeUpdateFailed,
      );
    });
    expect(
      screen.getByRole("button", { name: /支出绿 \/ 收入红/ }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
