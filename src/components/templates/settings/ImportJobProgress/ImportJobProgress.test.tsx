import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { importJobMessages } from "internal/dataImport";
import { importJobPageMessages } from "config/dataImportExportMessages";
import {
  makeFinishedImportJobView,
  makeImportJobView,
} from "test/mocks/importJob";
import type {
  LoadImportJobAction,
  LoadImportJobFailedRowsAction,
  RetryImportJobAction,
  StopImportJobAction,
} from "types/dataImport";

import { ImportJobProgressTemplate } from "./ImportJobProgress";

const saveFileMock = vi.hoisted(() => vi.fn());
vi.mock("utils/saveFile", async (importOriginal) => ({
  ...(await importOriginal<typeof import("utils/saveFile")>()),
  saveFile: saveFileMock,
}));
import {
  importJobPollMilliseconds,
  importJobResumeMilliseconds,
} from "./useImportJobProgress";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const job = makeImportJobView();
const runPath = `/api/import-jobs/${job.id}/run?ledgerId=${ledgerId}`;
const fetchMock = vi.fn(async () => new Response(null, { status: 202 }));

function renderTemplate({
  initialJob = job,
  loadFailedRowsAction = vi.fn<LoadImportJobFailedRowsAction>(async () => ({})),
  retryJobAction = vi.fn<RetryImportJobAction>(async () => ({})),
  loadJobAction = vi.fn<LoadImportJobAction>(async () => ({ job })),
  stopJobAction = vi.fn<StopImportJobAction>(async () => ({})),
}: {
  initialJob?: typeof job;
  loadFailedRowsAction?: LoadImportJobFailedRowsAction;
  retryJobAction?: RetryImportJobAction;
  loadJobAction?: LoadImportJobAction;
  stopJobAction?: StopImportJobAction;
} = {}) {
  render(
    <ImportJobProgressTemplate
      initialJob={initialJob}
      ledgerId={ledgerId}
      loadFailedRowsAction={loadFailedRowsAction}
      loadJobAction={loadJobAction}
      retryJobAction={retryJobAction}
      stopJobAction={stopJobAction}
    />,
  );
  return { loadFailedRowsAction, loadJobAction, retryJobAction, stopJobAction };
}

beforeEach(() => {
  saveFileMock.mockReset();
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ImportJobProgressTemplate", () => {
  it("导入中显示文件、进度、照片张数、可以离开的提示与停止按钮", () => {
    renderTemplate();

    expect(screen.getByRole("heading", { name: "导入进度" })).toBeVisible();
    expect(screen.getByText("随手记_2026.xlsx")).toBeVisible();
    expect(
      screen.getByText("从随手记导入 · 12月21日 01:45 开始"),
    ).toBeVisible();
    expect(screen.getByText("导入中")).toBeVisible();
    expect(screen.getByText("63 / 122 笔")).toBeVisible();
    expect(screen.getByText("成功 61")).toBeVisible();
    expect(screen.getByText("失败 2")).toBeVisible();
    expect(screen.getByText("照片 18 / 40 张")).toBeVisible();
    expect(
      screen.getByRole("progressbar", { name: "63 / 122 笔" }),
    ).toHaveAttribute("aria-valuenow", "52");
    expect(screen.getByText(/可以离开这个页面/)).toBeVisible();
    expect(screen.getByRole("button", { name: "停止导入" })).toBeVisible();
    expect(screen.getByText("停止后，已导入的记录会保留。")).toBeVisible();
  });

  it("打开时接手中断的导入，之后定时刷新进度并再次接手", async () => {
    vi.useFakeTimers();
    const next = makeImportJobView({ successCount: 100 });
    const { loadJobAction } = renderTemplate({
      loadJobAction: vi.fn(async () => ({ job: next })),
    });
    expect(fetchMock).toHaveBeenCalledWith(runPath, { method: "POST" });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(importJobPollMilliseconds);
    });
    expect(loadJobAction).toHaveBeenCalledWith(job.id);
    expect(screen.getByText("成功 100")).toBeVisible();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(importJobResumeMilliseconds);
    });
    expect(fetchMock.mock.calls.length).toBeGreaterThan(1);
  });

  it("导入结束后显示结果，不再刷新", async () => {
    vi.useFakeTimers();
    const finished = makeFinishedImportJobView();
    const loadJobAction = vi.fn(async () => ({ job: finished }));
    renderTemplate({ loadJobAction });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(importJobPollMilliseconds);
    });
    expect(screen.getByText("部分失败")).toBeVisible();
    expect(screen.getByText("已导入 119 笔，3 笔未导入")).toBeVisible();
    expect(screen.getAllByText("支出")[0]).toBeVisible();
    expect(
      screen.getByText("第 12、48 行：找不到分类「宠物›猫粮」。"),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "停止导入" }),
    ).not.toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(importJobPollMilliseconds * 3);
    });
    expect(loadJobAction).toHaveBeenCalledOnce();
  });

  it("已结束的导入打开时不请求执行入口", () => {
    renderTemplate({ initialJob: makeFinishedImportJobView() });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("停止后显示导入了多少笔", async () => {
    const stopped = makeImportJobView({ status: "stopped" });
    const { stopJobAction } = renderTemplate({
      loadJobAction: vi.fn(async () => ({ job: stopped })),
    });

    fireEvent.click(screen.getByRole("button", { name: "停止导入" }));

    expect(await screen.findByText("已停止，导入了 61 / 122 笔")).toBeVisible();
    expect(stopJobAction).toHaveBeenCalledWith(job.id);
    expect(screen.getByText("已停止")).toBeVisible();
  });

  it("停止失败时显示原因，可以再试", async () => {
    renderTemplate({
      stopJobAction: vi.fn(async () => ({
        error: importJobMessages.stopFailed,
      })),
    });

    fireEvent.click(screen.getByRole("button", { name: "停止导入" }));

    expect(await screen.findByText(importJobMessages.stopFailed)).toBeVisible();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "停止导入" })).toBeEnabled(),
    );
  });

  it("部分失败时分开显示可以直接重试与需要先修改的行", () => {
    renderTemplate({ initialJob: makeFinishedImportJobView() });

    expect(screen.getByText(importJobPageMessages.retryableTag)).toBeVisible();
    expect(screen.getByText(importJobPageMessages.needsFixTag)).toBeVisible();
    expect(
      screen.getByText("第 77 行：该条记录的小票照片上传失败，未创建记录。"),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "重试失败的 3 笔" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "下载失败的行" })).toBeVisible();
  });

  it("全部成功时不显示重试与下载", () => {
    renderTemplate({
      initialJob: makeFinishedImportJobView({ details: [], failureCount: 0 }),
    });

    expect(
      screen.queryByRole("button", { name: /重试失败/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "下载失败的行" }),
    ).not.toBeInTheDocument();
  });

  it("重试后回到导入中，并接手执行", async () => {
    const { retryJobAction } = renderTemplate({
      initialJob: makeFinishedImportJobView(),
      loadJobAction: vi.fn(async () => ({ job })),
    });

    fireEvent.click(screen.getByRole("button", { name: "重试失败的 3 笔" }));

    expect(await screen.findByText("导入中")).toBeVisible();
    expect(retryJobAction).toHaveBeenCalledWith(job.id);
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(runPath, { method: "POST" }),
    );
  });

  it("重试没能开始时显示原因", async () => {
    renderTemplate({
      initialJob: makeFinishedImportJobView(),
      retryJobAction: vi.fn(async () => ({
        error: importJobMessages.alreadyRunning,
      })),
    });

    fireEvent.click(screen.getByRole("button", { name: "重试失败的 3 笔" }));

    expect(
      await screen.findByText(importJobMessages.alreadyRunning),
    ).toBeVisible();
  });

  it("下载失败的行时按原文件名存成 Excel", async () => {
    const { loadFailedRowsAction } = renderTemplate({
      initialJob: makeFinishedImportJobView(),
      loadFailedRowsAction: vi.fn(async () => ({
        fileName: "随手记_2026.xlsx",
        rows: [],
      })),
    });

    fireEvent.click(screen.getByRole("button", { name: "下载失败的行" }));

    await waitFor(() => expect(saveFileMock).toHaveBeenCalledOnce());
    expect(loadFailedRowsAction).toHaveBeenCalledWith(job.id);
    expect(saveFileMock.mock.calls[0][1]).toBe("随手记_2026_失败的行.xlsx");
  });

  it("失败的行读取失败时显示原因", async () => {
    renderTemplate({
      initialJob: makeFinishedImportJobView(),
      loadFailedRowsAction: vi.fn(async () => ({
        error: importJobMessages.failedRowsFailed,
      })),
    });

    fireEvent.click(screen.getByRole("button", { name: "下载失败的行" }));

    expect(
      await screen.findByText(importJobMessages.failedRowsFailed),
    ).toBeVisible();
    expect(saveFileMock).not.toHaveBeenCalled();
  });
});
