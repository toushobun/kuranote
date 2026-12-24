import { routerMock } from "test/mocks/navigation";
import { setupGuardHistoryMock } from "test/mockGuardHistory";
import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
setupGuardHistoryMock();
vi.mock("next/navigation", () => import("test/mocks/navigation"));
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  categoryErrorCodes,
  categoryErrorMessages,
  categoryWriteErrorMessages,
} from "internal/category";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { dragSortable, dropSortable, mockSortableRects } from "test/sortable";

import type {
  CategoryActionState,
  CategoryStateAction,
} from "types/categories";

import { CategoriesActionStateTemplate } from "./CategoriesActionState";

vi.mock("molecules/ui/OperationFeedbackDialogs", { spy: true });

const rootId = "00000000-0000-4000-8000-000000000101";
const secondRootId = "00000000-0000-4000-8000-000000000102";

const categories = [
  {
    children: [],
    created_at: "2026-01-01T00:00:00.000Z",
    icon_name: "dining",
    id: rootId,
    name: "餐饮",
    parent_id: null,
    sort_order: 10,
    type: "expense" as const,
  },
  {
    children: [],
    created_at: "2026-01-01T00:00:00.000Z",
    icon_name: "supermarket",
    id: secondRootId,
    name: "日常购物",
    parent_id: null,
    sort_order: 20,
    type: "expense" as const,
  },
];

const successAction: CategoryStateAction = async () => ({});

function renderTemplate({
  archiveCategoryAction = successAction,
  createCategoryAction = successAction,
  mergeCategoryAction = successAction,
  moveCategoryAction = async () => ({}),
  reorderCategoryAction = async () => ({}),
  updateCategoryAction = successAction,
}: {
  archiveCategoryAction?: CategoryStateAction;
  createCategoryAction?: CategoryStateAction;
  mergeCategoryAction?: CategoryStateAction;
  moveCategoryAction?: (formData: FormData) => Promise<CategoryActionState>;
  reorderCategoryAction?: (formData: FormData) => Promise<CategoryActionState>;
  updateCategoryAction?: CategoryStateAction;
} = {}) {
  return render(
    <ConfirmDialogTestProviders>
      <CategoriesActionStateTemplate
        archiveCategoryAction={archiveCategoryAction}
        ledgerId="ledger-1"
        canManageCategories
        categories={categories}
        createCategoryAction={createCategoryAction}
        loadRecordCountsAction={async () => ({ recordCounts: {} })}
        mergeCategoryAction={mergeCategoryAction}
        moveCategoryAction={moveCategoryAction}
        parentOptions={categories.map((category) => ({
          id: category.id,
          name: category.name,
          type: category.type,
        }))}
        reorderCategoryAction={reorderCategoryAction}
        updateCategoryAction={updateCategoryAction}
      />
    </ConfirmDialogTestProviders>,
  );
}

async function confirmCategoryArchive() {
  const confirmDialog = await screen.findByRole("dialog", {
    name: "归档该分类？",
  });
  fireEvent.click(
    within(confirmDialog).getByRole("button", {
      name: "归档",
    }),
  );
}

const replaceLocation = window.history.replaceState.bind(window.history);
beforeEach(() => {
  replaceLocation(null, "", "/categories");
});

afterEach(() => {
  // 分组展开状态记在 sessionStorage，测试之间不能互相影响。
  sessionStorage.clear();
  cleanup();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute("data-user-theme");
});

describe("CategoriesActionStateTemplate", () => {
  it.each([true, false])(
    "确认保存结果为 %s 时按结果处理原导航",
    async (success) => {
      const createCategoryAction = vi
        .fn<CategoryStateAction>()
        .mockResolvedValueOnce(
          success ? { success: "新增成功" } : { error: "新增失败" },
        )
        .mockResolvedValueOnce({ success: "重试成功" });
      renderTemplate({ createCategoryAction });
      routerMock.push.mockClear();
      const returnLink = screen.getByRole("link", { name: "返回设置" });
      fireEvent.click(screen.getByRole("button", { name: "新增分类" }));
      const name = screen.getByRole("textbox", { name: "分类名称" });
      fireEvent.change(name, { target: { value: "分类草稿" } });
      fireEvent.click(returnLink);
      const prompt = screen.getByRole("dialog", { name: "尚未保存" });
      fireEvent.click(
        within(prompt).getByRole("button", { name: "保存并退出" }),
      );

      if (success) {
        await waitFor(() =>
          expect(routerMock.push).toHaveBeenCalledExactlyOnceWith("/settings"),
        );
        await waitFor(() => expect(name).not.toBeInTheDocument());
      } else {
        await screen.findByText("新增失败", { exact: true });
        expect(name).toHaveValue("分类草稿");
        expect(routerMock.push).not.toHaveBeenCalled();
        const form = await screen.findByRole("dialog", { name: "新增分类" });
        fireEvent.click(within(form).getByRole("button", { name: "新增分类" }));
        await waitFor(() => expect(name).not.toBeInTheDocument());
        expect(routerMock.push).not.toHaveBeenCalled();
      }
    },
  );

  it.each([
    ["新增", "新增分类", "新增分类", "新增成功"],
    ["编辑", "编辑餐饮", "保存", "保存成功"],
    ["归档", "编辑餐饮", "归档该分类", "归档成功"],
  ])(
    "%s 成功后关闭弹窗、显示提示并支持再次提交",
    async (_, opener, submit, message) => {
      const action = vi.fn(
        async (): Promise<CategoryActionState> => ({ success: message }),
      );
      renderTemplate({
        createCategoryAction: action,
        updateCategoryAction: action,
        archiveCategoryAction: action,
      });
      expect(
        screen.queryByText(/新增成功|保存成功|归档成功/),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "展开日常购物" }));

      for (let attempt = 0; attempt < 2; attempt += 1) {
        fireEvent.click(screen.getByRole("button", { name: opener }));
        const dialog = screen.getByRole("dialog");
        const modal = dialog.closest(".MuiModal-root");
        if (!modal) throw new Error("未找到弹窗容器");
        const modalZIndex = Number(getComputedStyle(modal).zIndex);
        fireEvent.change(
          within(dialog).getByRole("textbox", { name: "分类名称" }),
          {
            target: { value: "晚餐" },
          },
        );
        fireEvent.click(within(dialog).getByRole("button", { name: submit }));
        if (submit === "归档该分类") {
          await confirmCategoryArchive();
        }

        const status = (await screen.findByText(message)).closest<HTMLElement>(
          '[role="status"]',
        );
        expect(status).not.toBeNull();
        if (!status) throw new Error("未找到成功提示");
        expect(status).toHaveTextContent(message);
        const snackbar = status.closest(".MuiSnackbar-root");
        expect(snackbar).not.toBeNull();
        if (!snackbar) throw new Error("未找到成功提示容器");
        expect(SuccessFeedbackDialog).toHaveBeenCalledWith(
          expect.objectContaining({
            bottomOffset:
              "calc(calc(90px + env(safe-area-inset-bottom)) + 8px)",
            open: true,
            title: message,
          }),
          undefined,
        );
        expect(Number(getComputedStyle(snackbar).zIndex)).toBeGreaterThan(
          modalZIndex,
        );
        await waitFor(() =>
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
        );
        expect(
          screen.getByRole("button", { name: "收起日常购物" }),
        ).toBeInTheDocument();
        expect(window.location.pathname).toBe("/categories");
        expect(window.location.search).toBe("");
        expect(action).toHaveBeenCalledTimes(attempt + 1);

        fireEvent.click(within(status).getByRole("button", { name: "关闭" }));
        await waitFor(() =>
          expect(
            screen.queryByText(/新增成功|保存成功|归档成功/),
          ).not.toBeInTheDocument(),
        );
      }
    },
  );

  it("归档失败时留在归档确认弹窗内显示错误，取消后保留编辑弹窗和输入", async () => {
    renderTemplate({
      archiveCategoryAction: async () => ({
        error: categoryWriteErrorMessages.archiveFailed,
        errorKey: "archive-error-1",
      }),
    });
    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    const dialog = screen.getByRole("dialog", { name: "编辑分类" });
    const nameInput = within(dialog).getByRole("textbox", { name: "分类名称" });
    fireEvent.change(nameInput, { target: { value: "外食" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "归档该分类" }));
    await confirmCategoryArchive();

    const confirmDialog = screen.getByRole("dialog", { name: "归档该分类？" });
    expect(await within(confirmDialog).findByRole("alert")).toHaveTextContent(
      categoryWriteErrorMessages.archiveFailed,
    );
    fireEvent.click(
      within(confirmDialog).getByRole("button", { name: "取消" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "归档该分类？" }),
      ).not.toBeInTheDocument(),
    );
    expect(dialog).toBeInTheDocument();
    expect(nameInput).toHaveValue("外食");
    expect(
      screen.queryByText(/新增成功|保存成功|归档成功/),
    ).not.toBeInTheDocument();
    expect(window.location.pathname).toBe("/categories");
    expect(window.location.search).toBe("");
  });

  it("新增失败时显示弹框、保留输入且 URL 保持干净", async () => {
    const createCategoryAction = vi.fn(
      async (
        _previousState: CategoryActionState,
        _formData: FormData,
      ): Promise<CategoryActionState> => {
        void _previousState;
        void _formData;
        return {
          error: categoryErrorMessages[categoryErrorCodes.createFailed],
          errorKey: "create-error-1",
        };
      },
    );
    renderTemplate({ createCategoryAction });

    fireEvent.click(screen.getByRole("button", { name: "新增分类" }));
    const dialog = screen.getByRole("dialog", { name: "新增分类" });
    const nameInput = within(dialog).getByRole("textbox", { name: "分类名称" });
    fireEvent.change(nameInput, { target: { value: "晚餐" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "新增分类" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("分类新增失败");
    expect(alert).toHaveTextContent(
      categoryErrorMessages[categoryErrorCodes.createFailed],
    );
    expect(nameInput).toHaveValue("晚餐");
    expect(window.location.pathname).toBe("/categories");
    expect(window.location.search).toBe("");
  });

  it("编辑失败时保持编辑弹窗和用户输入", async () => {
    const updateCategoryAction = vi.fn(
      async (
        _previousState: CategoryActionState,
        _formData: FormData,
      ): Promise<CategoryActionState> => {
        void _previousState;
        void _formData;
        return {
          error: categoryErrorMessages[categoryErrorCodes.updateFailed],
          errorKey: "update-error-1",
        };
      },
    );
    renderTemplate({ updateCategoryAction });

    fireEvent.click(screen.getByRole("button", { name: "编辑餐饮" }));
    const dialog = screen.getByRole("dialog", { name: "编辑分类" });
    const nameInput = within(dialog).getByRole("textbox", { name: "分类名称" });
    fireEvent.change(nameInput, { target: { value: "外食" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "保存" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      categoryErrorMessages[categoryErrorCodes.updateFailed],
    );
    expect(
      screen.getByRole("dialog", { name: "编辑分类" }),
    ).toBeInTheDocument();
    expect(nameInput).toHaveValue("外食");
  });

  it("排序失败时回滚并通过统一弹框反馈", async () => {
    const reorderCategoryAction = vi.fn(async () => ({
      error: categoryErrorMessages[categoryErrorCodes.reorderConflict],
      errorKey: "reorder-error-1",
    }));
    renderTemplate({ reorderCategoryAction });
    const handle = screen.getByRole("button", { name: "调整餐饮排序" });

    mockSortableRects({ [rootId]: 0, [secondRootId]: 100 });
    await dragSortable(handle, 20, 140);
    await dropSortable();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("分类排序保存失败");
    expect(alert).toHaveTextContent(
      categoryErrorMessages[categoryErrorCodes.reorderConflict],
    );
    await waitFor(() => expect(reorderCategoryAction).toHaveBeenCalledOnce());
    expect(screen.getByText("餐饮")).toBeInTheDocument();
  });
});
