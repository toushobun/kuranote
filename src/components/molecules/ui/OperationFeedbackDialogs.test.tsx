import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { act, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UserThemeProvider } from "theme/UserThemeProvider";
import { designTokens, theme } from "theme/theme";
import { expectInBodyPortal } from "test/bodyPortal";
import { preloadImage } from "utils/preloadImage";

import {
  ConfirmationDialog,
  DeleteConfirmationDialog,
  FailureFeedbackDialog,
  OperationFeedback,
  SuccessFeedbackDialog,
  useFeedbackToasts,
} from "./OperationFeedbackDialogs";

vi.mock("utils/preloadImage", () => ({ preloadImage: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.documentElement.removeAttribute("data-user-theme");
});

function renderWithUserTheme(children: ReactNode) {
  return render(<UserThemeProvider>{children}</UserThemeProvider>);
}

function getDocumentCssText() {
  return Array.from(document.styleSheets)
    .flatMap((styleSheet) => Array.from(styleSheet.cssRules))
    .map((rule) => rule.cssText)
    .join("\n");
}

describe("SuccessFeedbackDialog", () => {
  it("显示标题、说明文，点击关闭按钮触发回调", () => {
    const onClose = vi.fn();

    render(
      <SuccessFeedbackDialog
        description="这条记录已经保存。"
        onClose={onClose}
        open
        title="保存成功"
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("保存成功");
    expect(screen.getByText("这条记录已经保存。")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "关闭" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("需要显示在弹窗上层时挂载到页面根节点", () => {
    const { container } = render(
      <div>
        <SuccessFeedbackDialog
          aboveModal
          onClose={vi.fn()}
          open
          title="复制成功"
        />
      </div>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("复制成功");
    expectInBodyPortal(
      screen.getByRole("status"),
      ".MuiSnackbar-root",
      container,
    );
  });

  it("3 秒后自动触发关闭回调", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();

    render(
      <SuccessFeedbackDialog
        description="这条记录已经保存。"
        onClose={onClose}
        open
        title="保存成功"
      />,
    );

    vi.advanceTimersByTime(2999);
    expect(onClose).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("FailureFeedbackDialog", () => {
  it.each([undefined, false])(
    "失败提示默认高于弹窗且允许显式关闭：%s",
    (aboveModal) => {
      const { container } = render(
        <ThemeProvider theme={theme}>
          <ConfirmationDialog
            open
            onCancel={vi.fn()}
            onConfirm={vi.fn()}
            title="编辑"
          />
          <FailureFeedbackDialog
            aboveModal={aboveModal}
            open
            onClose={vi.fn()}
            title="保存失败"
          />
        </ThemeProvider>,
      );
      const alert = screen.getByRole("alert", { hidden: true });
      const snackbar = alert.closest(".MuiSnackbar-root")!;
      expect(getComputedStyle(snackbar).zIndex).toBe(
        String(
          aboveModal === false ? theme.zIndex.modal - 1 : theme.zIndex.snackbar,
        ),
      );
      expect(container.contains(alert)).toBe(aboveModal === false);
    },
  );

  it("显示失败内容并触发关闭回调", () => {
    const onClose = vi.fn();

    render(
      <FailureFeedbackDialog
        description="请稍后再试。"
        onClose={onClose}
        open
        title="保存失败"
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("保存失败");
    expect(screen.getByText("请稍后再试。")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "关闭" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("成功与失败图标消费独立反馈语义色变量", () => {
    render(
      <>
        <SuccessFeedbackDialog onClose={vi.fn()} open title="保存成功" />
        <FailureFeedbackDialog onClose={vi.fn()} open title="保存失败" />
      </>,
    );

    const cssText = getDocumentCssText();

    expect(cssText).toContain("var(--user-theme-feedback-success-bg)");
    expect(cssText).toContain("var(--user-theme-feedback-success-text)");
    expect(cssText).toContain("var(--user-theme-feedback-error-bg)");
    expect(cssText).toContain("var(--user-theme-feedback-error-text)");
  });
});

describe("OperationFeedback", () => {
  it("没有反馈时不显示任何提示", () => {
    render(<OperationFeedback feedback={null} onClose={vi.fn()} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("成功反馈只显示成功提示", () => {
    render(
      <OperationFeedback
        feedback={{ kind: "success", title: "保存成功" }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("保存成功");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("失败反馈只显示失败标题与说明，并触发关闭回调", () => {
    const onClose = vi.fn();

    render(
      <OperationFeedback
        feedback={{
          kind: "failure",
          message: "请稍后再试。",
          title: "保存失败",
        }}
        onClose={onClose}
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("保存失败");
    expect(alert).toHaveTextContent("请稍后再试。");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("换成新的结果时再弹一条，旧的一条收起不清掉新的结果", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <OperationFeedback
        feedback={{ kind: "success", title: "保存成功" }}
        onClose={onClose}
      />,
    );

    rerender(
      <OperationFeedback
        feedback={{ kind: "success", title: "保存成功" }}
        onClose={onClose}
      />,
    );

    const statuses = screen.getAllByRole("status");
    expect(statuses).toHaveLength(2);

    fireEvent.click(within(statuses[0]).getByRole("button", { name: "关闭" }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(within(statuses[1]).getByRole("button", { name: "关闭" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("useFeedbackToasts", () => {
  function ToastHarness({
    onReady,
  }: {
    onReady: (toasts: ReturnType<typeof useFeedbackToasts>) => void;
  }) {
    const toasts = useFeedbackToasts();
    onReady(toasts);
    return <>{toasts.element}</>;
  }

  it("每调用一次弹出一条新的，旧的保留显示", () => {
    let toasts: ReturnType<typeof useFeedbackToasts> | null = null;
    render(<ToastHarness onReady={(value) => (toasts = value)} />);

    act(() => toasts?.showSuccess({ title: "保存成功" }));
    act(() => toasts?.showSuccess({ title: "保存成功" }));
    act(() =>
      toasts?.showFailure({ description: "请稍后再试。", title: "保存失败" }),
    );

    expect(screen.getAllByRole("status")).toHaveLength(2);
    expect(screen.getByRole("alert")).toHaveTextContent("请稍后再试。");
  });

  it("超过 3 条时最早的一条提前收起并通知调用方", () => {
    let toasts: ReturnType<typeof useFeedbackToasts> | null = null;
    const onOldestClose = vi.fn();
    render(<ToastHarness onReady={(value) => (toasts = value)} />);

    act(() =>
      toasts?.showSuccess({ onClose: onOldestClose, title: "第 1 条" }),
    );
    act(() => toasts?.showSuccess({ title: "第 2 条" }));
    act(() => toasts?.showSuccess({ title: "第 3 条" }));
    expect(onOldestClose).not.toHaveBeenCalled();

    act(() => toasts?.showSuccess({ title: "第 4 条" }));

    expect(onOldestClose).toHaveBeenCalledTimes(1);
  });
});

describe("ConfirmationDialog", () => {
  it("在真实 theme 下 Dialog 圆角使用 xl token", () => {
    render(
      <ThemeProvider theme={theme}>
        <ConfirmationDialog
          onCancel={vi.fn()}
          onConfirm={vi.fn()}
          open
          title="继续操作？"
        />
      </ThemeProvider>,
    );

    expect(getComputedStyle(screen.getByRole("dialog")).borderRadius).toBe(
      `${designTokens.radius.xl}px`,
    );
  });

  it("显示取消与确认按钮并触发各自回调", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmationDialog
        confirmLabel="继续"
        description="确认后会继续处理。"
        onCancel={onCancel}
        onConfirm={onConfirm}
        open
        title="继续这个操作？"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    fireEvent.click(screen.getByRole("button", { name: "继续" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("默认取消在左、确认在右；confirmFirst 时对调", () => {
    const props = {
      confirmLabel: "继续",
      onCancel: vi.fn(),
      onConfirm: vi.fn(),
      open: true,
      title: "继续这个操作？",
    };
    const { rerender } = render(<ConfirmationDialog {...props} />);
    const confirmIsFirst = () =>
      screen.getAllByRole("button")[0] ===
      screen.getByRole("button", { name: "继续" });

    expect(confirmIsFirst()).toBe(false);
    rerender(<ConfirmationDialog {...props} confirmFirst />);
    expect(confirmIsFirst()).toBe(true);
  });

  it("通用确认弹框默认不显示删除插图", () => {
    render(
      <ConfirmationDialog
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
        open
        title="继续操作？"
      />,
    );

    expect(document.querySelector("img")).toBeNull();
  });

  it("支持替换插图和按钮文案", () => {
    render(
      <ConfirmationDialog
        cancelLabel="返回"
        confirmLabel="继续"
        illustration={<div data-testid="custom-illustration" />}
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
        open
        title="继续操作？"
      />,
    );

    expect(screen.getByTestId("custom-illustration")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "返回" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "继续" })).toBeInTheDocument();
  });
});

describe("ConfirmationDialog 处理中与失败", () => {
  it("处理中确认按钮显示处理中文案，取消禁用，Esc 不关闭", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmationDialog
        confirmLabel="继续"
        onCancel={onCancel}
        onConfirm={onConfirm}
        open
        pending
        pendingLabel="处理中…"
        title="继续这个操作？"
      />,
    );

    const dialog = screen.getByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "处理中…" });
    expect(confirm).toHaveAttribute("aria-busy", "true");
    expect(confirm).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: "取消" })).toBeDisabled();

    fireEvent.click(confirm);
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("失败文案显示在弹窗内，仍可重试或取消", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();

    render(
      <ConfirmationDialog
        error="网络异常，请稍后重试。"
        onCancel={onCancel}
        onConfirm={onConfirm}
        open
        title="继续这个操作？"
      />,
    );

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "网络异常，请稍后重试。",
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "确认" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "取消" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("删除确认默认显示「删除中…」", () => {
    renderWithUserTheme(
      <DeleteConfirmationDialog
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
        open
        pending
        title="确认删除这条记录？"
      />,
    );

    expect(screen.getByRole("button", { name: "删除中…" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
});

describe("DeleteConfirmationDialog", () => {
  it("显示取消与删除按钮并触发各自回调", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();

    renderWithUserTheme(
      <DeleteConfirmationDialog
        description="删除后无法恢复。"
        onCancel={onCancel}
        onConfirm={onConfirm}
        open
        title="确认删除这条记录？"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    fireEvent.click(screen.getByRole("button", { name: "删除" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("按用户主题显示删除确认插图", () => {
    render(
      <UserThemeProvider initialThemeKey="deepSeaStarlight">
        <DeleteConfirmationDialog
          onCancel={vi.fn()}
          onConfirm={vi.fn()}
          open
          title="确认删除？"
        />
      </UserThemeProvider>,
    );

    expect(document.querySelector("img")).toHaveAttribute(
      "src",
      "/assets/kura-delete-confirm/delete_illustration_deep_sea.webp",
    );
  });

  it("弹窗还没打开时就预加载当前主题的删除确认插图", () => {
    render(
      <UserThemeProvider initialThemeKey="sakuraStory">
        <DeleteConfirmationDialog
          onCancel={vi.fn()}
          onConfirm={vi.fn()}
          open={false}
          title="确认删除？"
        />
      </UserThemeProvider>,
    );

    expect(document.querySelector("img")).toBeNull();
    expect(preloadImage).toHaveBeenCalledWith(
      "/assets/kura-delete-confirm/delete_illustration_sakura_story.webp",
    );
  });
});
