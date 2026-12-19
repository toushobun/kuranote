import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ConfirmDialogTestProviders } from "test/ConfirmDialogTestProviders";
import { routerMock } from "test/mocks/navigation";
import {
  deleteTemporaryMemoFile,
  saveTemporaryMemoContent,
  uploadTemporaryMemoFile,
} from "utils/temporaryMemoClient";

import { TemporaryMemoPanel } from "./TemporaryMemoPanel";

vi.mock("utils/temporaryMemoClient", async (importOriginal) => ({
  ...(await importOriginal<typeof import("utils/temporaryMemoClient")>()),
  deleteTemporaryMemoFile: vi.fn(),
  getTemporaryMemoFileDownloadUrl: vi.fn(),
  saveTemporaryMemoContent: vi.fn(),
  uploadTemporaryMemoFile: vi.fn(),
}));

const zipFile = {
  byteSize: 1536,
  contentType: "application/zip" as const,
  createdAt: "2026-12-16T00:00:00Z",
  fileName: "资料.zip",
  id: "11111111-1111-4111-8111-111111111111",
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderPanel(files = [zipFile]) {
  return render(
    <ConfirmDialogTestProviders>
      <TemporaryMemoPanel initialView={{ content: "旧内容", files }} />
    </ConfirmDialogTestProviders>,
  );
}

describe("TemporaryMemoPanel", () => {
  it("文字框上限与商家备注相同，改动后才能保存", async () => {
    vi.mocked(saveTemporaryMemoContent).mockResolvedValue({
      content: "新内容",
    });
    renderPanel();

    const input = screen.getByRole("textbox", { name: "备忘内容" });
    expect(input).toHaveAttribute("maxlength", "1000");
    const save = screen.getByRole("button", { name: "保存" });
    expect(save).toBeDisabled();

    fireEvent.change(input, { target: { value: "新内容" } });
    expect(screen.getByText("3 / 1000")).toBeInTheDocument();
    fireEvent.click(save);

    await waitFor(() =>
      expect(saveTemporaryMemoContent).toHaveBeenCalledWith("新内容"),
    );
    expect(await screen.findByText("已保存")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "保存" })).toBeDisabled();
    // 经 API 写入，成功后刷新路由缓存。
    expect(routerMock.refresh).toHaveBeenCalledOnce();
  });

  it("上传 ZIP 后加到列表最前面", async () => {
    const uploaded = {
      ...zipFile,
      fileName: "新的.zip",
      id: "22222222-2222-4222-8222-222222222222",
    };
    vi.mocked(uploadTemporaryMemoFile).mockResolvedValue(uploaded);
    renderPanel();

    const file = new File(["zip"], "新的.zip", { type: "application/zip" });
    fireEvent.change(screen.getByTestId("temporary-memo-file-input"), {
      target: { files: [file] },
    });

    await waitFor(() =>
      expect(uploadTemporaryMemoFile).toHaveBeenCalledWith(file),
    );
    // 上传期间旧列表已在画面上，要等新文件加到最前面后再断言。
    await waitFor(() =>
      expect(
        screen.getAllByRole("listitem").map((item) => item.textContent),
      ).toEqual([
        expect.stringContaining("新的.zip"),
        expect.stringContaining("资料.zip"),
      ]),
    );
    expect(routerMock.refresh).toHaveBeenCalledOnce();
  });

  it("不支持的文件不上传，直接提示", async () => {
    renderPanel([]);

    fireEvent.change(screen.getByTestId("temporary-memo-file-input"), {
      target: {
        files: [new File(["pdf"], "a.pdf", { type: "application/pdf" })],
      },
    });

    expect(
      await screen.findByText("只能上传 ZIP 压缩包或图片。"),
    ).toBeInTheDocument();
    expect(uploadTemporaryMemoFile).not.toHaveBeenCalled();
    expect(routerMock.refresh).not.toHaveBeenCalled();
    expect(screen.getByText("还没有文件")).toBeInTheDocument();
  });

  it("确认后删除文件并从列表移除", async () => {
    vi.mocked(deleteTemporaryMemoFile).mockResolvedValue(undefined);
    renderPanel();

    const row = screen.getByRole("listitem");
    expect(within(row).getByText("1.5 KB")).toBeInTheDocument();
    fireEvent.click(within(row).getByRole("button", { name: "删除" }));
    const dialog = await screen.findByRole("dialog", {
      name: "删除这个文件？",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "删除" }));

    await waitFor(() =>
      expect(deleteTemporaryMemoFile).toHaveBeenCalledWith(zipFile.id),
    );
    expect(await screen.findByText("还没有文件")).toBeInTheDocument();
    expect(routerMock.refresh).toHaveBeenCalledOnce();
  });

  it("删除失败时留在确认弹窗内显示错误，文件仍在列表", async () => {
    vi.mocked(deleteTemporaryMemoFile).mockRejectedValue(
      new Error("文件删除失败，请稍后重试。"),
    );
    renderPanel();

    const row = screen.getByRole("listitem");
    fireEvent.click(within(row).getByRole("button", { name: "删除" }));
    const dialog = await screen.findByRole("dialog", {
      name: "删除这个文件？",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "删除" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "文件删除失败，请稍后重试。",
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "取消" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "删除这个文件？" }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("listitem")).toBeInTheDocument();
  });
});
