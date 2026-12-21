import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import {
  makeFinishedImportJobView,
  makeImportJobView,
} from "test/mocks/importJob";

import { ImportJobProgressTemplate } from "./ImportJobProgress";

const running = makeImportJobView();
/** 刚导入完：撤回只在导入结束后 30 分钟内显示。 */
const justFinishedAt = new Date().toISOString();

const meta = {
  title: "Templates/Settings/ImportJobProgressTemplate",
  component: ImportJobProgressTemplate,
  args: {
    initialJob: running,
    ledgerId: "00000000-0000-4000-8000-000000000032",
    // Story 里进度不变；停止后显示「已停止」。
    loadFailedRowsAction: async () => ({
      fileName: running.fileName,
      rows: [],
    }),
    loadJobAction: async () => ({ job: running }),
    loadUndoSummaryAction: async () => ({
      summary: {
        editedCount: 5,
        linkedCount: 1,
        photoCount: 40,
        recordCount: 119,
      },
    }),
    retryJobAction: async () => ({}),
    stopJobAction: async () => ({}),
    undoJobAction: async () => ({}),
  },
} satisfies Meta<typeof ImportJobProgressTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = { name: "导入中" };

export const Partial: Story = {
  name: "完成（部分失败）",
  args: {
    initialJob: makeFinishedImportJobView({ finishedAt: justFinishedAt }),
  },
};

export const Completed: Story = {
  name: "完成（全部成功）",
  args: {
    initialJob: makeFinishedImportJobView({
      details: [],
      failureCount: 0,
      finishedAt: justFinishedAt,
      successCount: 122,
    }),
  },
};

export const Stopped: Story = {
  name: "已停止",
  args: {
    initialJob: makeImportJobView({
      finishedAt: "2026-12-20T16:50:00.000Z",
      status: "stopped",
    }),
  },
};

export const Undone: Story = {
  name: "已撤回",
  args: {
    initialJob: makeFinishedImportJobView({
      details: [],
      failureCount: 0,
      successCount: 122,
      undoneAt: "2026-12-20T17:10:00.000Z",
    }),
  },
};
