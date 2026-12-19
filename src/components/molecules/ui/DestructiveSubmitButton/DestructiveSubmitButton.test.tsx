import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UserThemeProvider } from "theme/UserThemeProvider";

import { DestructiveSubmitButton } from "./DestructiveSubmitButton";

const idleState = {};

const buttonProps = {
  confirmLabel: "删除账户",
  description: "删除后该账户将从账户列表中隐藏，历史记录不会被删除。",
  label: "删除",
  pending: false,
  state: idleState,
  title: "删除账户？",
} as const;

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute("data-user-theme");
});

function renderWithUserTheme(children: ReactNode) {
  return render(<UserThemeProvider>{children}</UserThemeProvider>);
}

describe("DestructiveSubmitButton", () => {
  it("渲染按钮", () => {
    renderWithUserTheme(
      <form>
        <DestructiveSubmitButton {...buttonProps} />
      </form>,
    );

    expect(screen.getByRole("button", { name: "删除" })).toBeInTheDocument();
  });

  it("点击后显示统一确认弹窗", () => {
    renderWithUserTheme(
      <form>
        <DestructiveSubmitButton {...buttonProps} />
      </form>,
    );

    fireEvent.click(screen.getByRole("button", { name: "删除" }));

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("heading", { name: "删除账户？" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "取消" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "删除账户" }),
    ).toBeInTheDocument();
  });

  it("确认后提交指定表单", async () => {
    const handleSubmit = vi.fn();

    renderWithUserTheme(
      <>
        <form
          id="archive-form"
          onSubmit={(event) => {
            event.preventDefault();
            handleSubmit();
          }}
        />
        <DestructiveSubmitButton {...buttonProps} formId="archive-form" />
      </>,
    );

    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "删除账户",
      }),
    );

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });
    // 提交后等待表单 Action 的结果，处理中不关闭弹窗。
    expect(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "删除中…",
      }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("表单 Action 返回失败时在弹窗内显示错误，成功后关闭", async () => {
    function Harness() {
      const [state, setState] = useState<{ error?: string }>(idleState);
      return (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setState(
              state.error ? {} : { error: "该账户仍有余额，无法删除。" },
            );
          }}
        >
          <DestructiveSubmitButton
            {...buttonProps}
            pendingLabel="归档中…"
            state={state}
          />
        </form>
      );
    }
    renderWithUserTheme(<Harness />);

    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "删除账户" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "该账户仍有余额，无法删除。",
    );

    fireEvent.click(within(dialog).getByRole("button", { name: "删除账户" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("取消时关闭弹窗且不提交", async () => {
    const handleSubmit = vi.fn();

    renderWithUserTheme(
      <form onSubmit={handleSubmit}>
        <DestructiveSubmitButton {...buttonProps} />
      </form>,
    );

    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "删除账户？" })).toBeNull();
    });
    expect(handleSubmit).not.toHaveBeenCalled();
  });
});
