import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { importJobMessages } from "internal/dataImport";
import { translate } from "i18n/translate";
import {
  makeFinishedImportJobView,
  makeImportJobView,
} from "test/mocks/importJob";
import type {
  LoadImportJobAction,
  LoadImportJobFailedRowsAction,
  LoadImportJobUndoSummaryAction,
  RetryImportJobAction,
  StopImportJobAction,
  UndoImportJobAction,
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
  loadUndoSummaryAction = vi.fn<LoadImportJobUndoSummaryAction>(async () => ({
    summary: {
      editedCount: 5,
      linkedCount: 1,
      photoCount: 40,
      recordCount: 119,
    },
  })),
  stopJobAction = vi.fn<StopImportJobAction>(async () => ({})),
  undoJobAction = vi.fn<UndoImportJobAction>(async () => ({})),
}: {
  initialJob?: typeof job;
  loadFailedRowsAction?: LoadImportJobFailedRowsAction;
  retryJobAction?: RetryImportJobAction;
  loadJobAction?: LoadImportJobAction;
  loadUndoSummaryAction?: LoadImportJobUndoSummaryAction;
  stopJobAction?: StopImportJobAction;
  undoJobAction?: UndoImportJobAction;
} = {}) {
  render(
    <ImportJobProgressTemplate
      initialJob={initialJob}
      ledgerId={ledgerId}
      loadFailedRowsAction={loadFailedRowsAction}
      loadJobAction={loadJobAction}
      loadUndoSummaryAction={loadUndoSummaryAction}
      retryJobAction={retryJobAction}
      stopJobAction={stopJobAction}
      undoJobAction={undoJobAction}
    />,
  );
  return {
    loadFailedRowsAction,
    loadJobAction,
    loadUndoSummaryAction,
    retryJobAction,
    stopJobAction,
    undoJobAction,
  };
}

beforeEach(() => {
  saveFileMock.mockReset();
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
});

/** 撤回只在导入结束后 30 分钟内；把时钟放到导入结束（16:52）后 10 分钟。 */
function withinUndoWindow() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-20T17:02:00.000Z"));
}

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
    expect(screen.getByText("可以离开，导入会在后台继续")).toBeVisible();
    expect(screen.getByRole("button", { name: "停止导入" })).toBeVisible();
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

  /** 点「停止导入」并通过第一次确认，返回第二次确认弹窗。 */
  async function openStopSecondConfirm() {
    fireEvent.click(screen.getByRole("button", { name: "停止导入" }));
    const first = await screen.findByRole("dialog", { name: "停止导入？" });
    expect(first).toHaveTextContent(
      "已导入的记录会保留，还没导入的部分不再导入。",
    );
    fireEvent.click(within(first).getByRole("button", { name: "停止" }));
    return screen.findByRole("dialog", { name: "真的要停止吗？" });
  }

  it("停止要确认两次，第二次确定按钮在左边，停止后显示导入了多少笔", async () => {
    const stopped = makeImportJobView({ status: "stopped" });
    const { stopJobAction } = renderTemplate({
      loadJobAction: vi.fn(async () => ({ job: stopped })),
    });

    const second = await openStopSecondConfirm();
    const buttons = within(second).getAllByRole("button");
    expect(buttons[0]).toBe(
      within(second).getByRole("button", { name: "确定停止" }),
    );
    expect(stopJobAction).not.toHaveBeenCalled();
    fireEvent.click(buttons[0]);

    expect(await screen.findByText("已停止，导入了 61 / 122 笔")).toBeVisible();
    expect(stopJobAction).toHaveBeenCalledWith(job.id);
    expect(screen.getByText("已停止")).toBeVisible();
  });

  it("取消时不停止", async () => {
    const { stopJobAction } = renderTemplate();

    fireEvent.click(screen.getByRole("button", { name: "停止导入" }));
    fireEvent.click(
      within(
        await screen.findByRole("dialog", { name: "停止导入？" }),
      ).getByRole("button", { name: "取消" }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "停止导入？" }),
      ).not.toBeInTheDocument(),
    );
    expect(stopJobAction).not.toHaveBeenCalled();
  });

  it("停止失败时留在第二次确认里显示原因", async () => {
    renderTemplate({
      stopJobAction: vi.fn(async () => ({
        error: importJobMessages.stopFailed,
      })),
    });

    fireEvent.click(
      within(await openStopSecondConfirm()).getByRole("button", {
        name: "确定停止",
      }),
    );

    expect(await screen.findByText(importJobMessages.stopFailed)).toBeVisible();
    expect(
      screen.getByRole("dialog", { name: "真的要停止吗？" }),
    ).toBeVisible();
  });

  it("停止前开始的那一批还在写时继续刷新，写完后不再刷新", async () => {
    vi.useFakeTimers();
    const settled = makeImportJobView({ status: "stopped" });
    const loadJobAction = vi.fn(async () => ({ job: settled }));
    renderTemplate({
      initialJob: makeImportJobView({ executing: true, status: "stopped" }),
      loadJobAction,
    });
    expect(
      screen.getByText(
        translate("dataImportExport.importJobPage.stopSettlingHint"),
      ),
    ).toBeVisible();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(loadJobAction).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByText(
        translate("dataImportExport.importJobPage.stopSettlingHint"),
      ),
    ).not.toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(loadJobAction).toHaveBeenCalledTimes(1);
  });

  it("部分失败时分开显示可以直接重试与需要先修改的行", () => {
    renderTemplate({ initialJob: makeFinishedImportJobView() });

    expect(
      screen.getByText(
        translate("dataImportExport.importJobPage.retryableTag"),
      ),
    ).toBeVisible();
    expect(
      screen.getByText(translate("dataImportExport.importJobPage.needsFixTag")),
    ).toBeVisible();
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

  it("导入中显示「导入进度」，结束后显示「导入详情」与撤回入口", () => {
    renderTemplate();
    expect(screen.getByRole("heading", { name: "导入进度" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "撤回这次导入" }),
    ).not.toBeInTheDocument();
  });

  it("撤回要确认两次，第二次确定按钮在左边", async () => {
    withinUndoWindow();
    const undoneJob = makeFinishedImportJobView({
      undoneAt: "2026-12-20T17:10:00.000Z",
    });
    const { undoJobAction } = renderTemplate({
      initialJob: makeFinishedImportJobView(),
      loadJobAction: vi.fn(async () => ({ job: undoneJob })),
    });
    expect(screen.getByRole("heading", { name: "导入详情" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "撤回这次导入" }));
    const first = await screen.findByRole("dialog", {
      name: "撤回这次导入？",
    });
    expect(first).toHaveTextContent(
      "将删除这次导入的 119 笔记录和 40 张照片，账户余额会随之恢复。其中 5 笔导入后改过，也会一起删除。另有 1 笔退款或报销关联着这些支出，也会一起删除。",
    );
    fireEvent.click(within(first).getByRole("button", { name: "撤回" }));

    const second = await screen.findByRole("dialog", {
      name: "真的要撤回吗？",
    });
    expect(second).toHaveTextContent("120 笔记录会被删除，删除后不能恢复。");
    const buttons = within(second).getAllByRole("button");
    expect(buttons[0]).toBe(
      within(second).getByRole("button", { name: "确定撤回" }),
    );
    expect(undoJobAction).not.toHaveBeenCalled();
    fireEvent.click(buttons[0]);

    expect(await screen.findByText("已撤回这次导入")).toBeVisible();
    expect(undoJobAction).toHaveBeenCalledWith(job.id);
    expect(screen.getByText("已撤回")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "撤回这次导入" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /重试失败/ }),
    ).not.toBeInTheDocument();
  });

  it("撤回失败时留在第二次确认里显示原因", async () => {
    withinUndoWindow();
    renderTemplate({
      initialJob: makeFinishedImportJobView(),
      undoJobAction: vi.fn(async () => ({
        error: importJobMessages.undoExpired,
      })),
    });

    fireEvent.click(screen.getByRole("button", { name: "撤回这次导入" }));
    fireEvent.click(
      within(
        await screen.findByRole("dialog", { name: "撤回这次导入？" }),
      ).getByRole("button", { name: "撤回" }),
    );
    fireEvent.click(
      within(
        await screen.findByRole("dialog", { name: "真的要撤回吗？" }),
      ).getByRole("button", { name: "确定撤回" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      importJobMessages.undoExpired,
    );
    expect(
      screen.getByRole("dialog", { name: "真的要撤回吗？" }),
    ).toBeVisible();
  });

  it("取消时不撤回", async () => {
    withinUndoWindow();
    const { undoJobAction } = renderTemplate({
      initialJob: makeFinishedImportJobView(),
    });

    fireEvent.click(screen.getByRole("button", { name: "撤回这次导入" }));
    fireEvent.click(
      within(
        await screen.findByRole("dialog", { name: "撤回这次导入？" }),
      ).getByRole("button", { name: "取消" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(undoJobAction).not.toHaveBeenCalled();
  });

  it("导入结束超过 30 分钟后不显示撤回", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-20T17:23:00.000Z"));
    renderTemplate({ initialJob: makeFinishedImportJobView() });

    expect(
      screen.queryByRole("button", { name: "撤回这次导入" }),
    ).not.toBeInTheDocument();
  });

  it("撤回入口下写明可以撤回的时间", () => {
    withinUndoWindow();
    renderTemplate({ initialJob: makeFinishedImportJobView() });

    expect(screen.getByText("导入结束后 30 分钟内可以撤回")).toBeVisible();
  });
});
