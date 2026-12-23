import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UserThemeProvider } from "theme/UserThemeProvider";

import {
  ConfirmDialogProvider,
  useConfirmDialog,
} from "./ConfirmDialogProvider";

afterEach(() => {
  cleanup();
});

function ConfirmDialogTrigger() {
  const confirm = useConfirmDialog();
  const [result, setResult] = useState<boolean | null>(null);

  async function openConfirm() {
    setResult(
      await confirm({
        confirmLabel: "继续",
        description: "确认后会继续处理。",
        title: "继续这个操作？",
      }),
    );
  }

  return (
    <>
      <button onClick={openConfirm} type="button">
        打开确认
      </button>
      <output data-testid="result">
        {result === null ? "pending" : String(result)}
      </output>
    </>
  );
}

function ConcurrentConfirmTrigger() {
  const confirm = useConfirmDialog();
  const [results, setResults] = useState<boolean[]>([]);

  function recordResult(result: boolean) {
    setResults((current) => [...current, result]);
  }

  function openConfirms() {
    void confirm({ title: "第一个操作？" }).then(recordResult);
    void confirm({ title: "第二个操作？" }).then(recordResult);
  }

  return (
    <>
      <button onClick={openConfirms} type="button">
        连续打开确认
      </button>
      <output data-testid="concurrent-results">{results.join(",")}</output>
    </>
  );
}

function renderProvider() {
  return render(
    <UserThemeProvider>
      <ConfirmDialogProvider>
        <ConfirmDialogTrigger />
      </ConfirmDialogProvider>
    </UserThemeProvider>,
  );
}

describe("ConfirmDialogProvider", () => {
  it("调用 confirm 后显示传入的标题和说明", () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "打开确认" }));

    expect(
      screen.getByRole("heading", { name: "继续这个操作？" }),
    ).toBeInTheDocument();
    expect(screen.getByText("确认后会继续处理。")).toBeInTheDocument();
  });

  it("确认后返回 true 并关闭弹窗", async () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "打开确认" }));
    fireEvent.click(screen.getByRole("button", { name: "继续" }));

    await waitFor(() => {
      expect(screen.getByTestId("result")).toHaveTextContent("true");
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("取消后返回 false 并关闭弹窗", async () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "打开确认" }));
    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    await waitFor(() => {
      expect(screen.getByTestId("result")).toHaveTextContent("false");
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("点击弹窗外关闭时返回 false 并关闭弹窗", async () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "打开确认" }));
    const dialogContainer = screen.getByRole("dialog").parentElement;

    expect(dialogContainer).not.toBeNull();
    fireEvent.mouseDown(dialogContainer!);
    fireEvent.click(dialogContainer!);

    await waitFor(() => {
      expect(screen.getByTestId("result")).toHaveTextContent("false");
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("新的 confirm 调用会将前一个未完成调用按取消处理", async () => {
    render(
      <UserThemeProvider>
        <ConfirmDialogProvider>
          <ConcurrentConfirmTrigger />
        </ConfirmDialogProvider>
      </UserThemeProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "连续打开确认" }));

    await waitFor(() => {
      expect(screen.getByTestId("concurrent-results")).toHaveTextContent(
        "false",
      );
    });
    expect(
      screen.getByRole("heading", { name: "第二个操作？" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "确认" }));

    await waitFor(() => {
      expect(screen.getByTestId("concurrent-results")).toHaveTextContent(
        "false,true",
      );
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("传入 action 时在弹窗内等待结果：失败显示错误可重试，成功才关闭", async () => {
    const finishes: ((failure: string | null) => void)[] = [];
    const action = vi.fn(
      () =>
        new Promise<string | null>((resolve) => {
          finishes.push(resolve);
        }),
    );

    function ActionTrigger() {
      const confirm = useConfirmDialog();
      const [result, setResult] = useState<boolean | null>(null);
      return (
        <>
          <button
            onClick={async () =>
              setResult(
                await confirm({
                  action,
                  pendingLabel: "删除中…",
                  title: "删除这个文件？",
                  tone: "delete",
                }),
              )
            }
            type="button"
          >
            打开删除确认
          </button>
          <output data-testid="action-result">
            {result === null ? "pending" : String(result)}
          </output>
        </>
      );
    }

    render(
      <UserThemeProvider>
        <ConfirmDialogProvider>
          <ActionTrigger />
        </ConfirmDialogProvider>
      </UserThemeProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "打开删除确认" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "删除" }));

    const pendingButton = await within(dialog).findByRole("button", {
      name: "删除中…",
    });
    expect(pendingButton).toHaveAttribute("aria-busy", "true");
    expect(within(dialog).getByRole("button", { name: "取消" })).toBeDisabled();
    // 处理中连点只执行一次。
    fireEvent.click(pendingButton);
    expect(action).toHaveBeenCalledOnce();

    await act(async () => finishes[0]?.("删除失败，请稍后重试。"));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "删除失败，请稍后重试。",
    );
    expect(screen.getByTestId("action-result")).toHaveTextContent("pending");

    fireEvent.click(within(dialog).getByRole("button", { name: "删除" }));
    await waitFor(() => expect(action).toHaveBeenCalledTimes(2));
    await act(async () => finishes[1]?.(null));

    await waitFor(() =>
      expect(screen.getByTestId("action-result")).toHaveTextContent("true"),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
