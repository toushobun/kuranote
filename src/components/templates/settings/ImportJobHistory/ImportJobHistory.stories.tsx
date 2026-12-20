import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import {
  makeFinishedImportJobView,
  makeImportJobView,
} from "test/mocks/importJob";

import { ImportJobHistoryTemplate } from "./ImportJobHistory";

const meta = {
  title: "Templates/Settings/ImportJobHistoryTemplate",
  component: ImportJobHistoryTemplate,
  args: {
    jobs: [
      makeImportJobView({ id: "00000000-0000-4000-8000-000000000071" }),
      makeFinishedImportJobView({
        createdAt: "2026-12-20T12:50:00.000Z",
        details: [],
        failureCount: 0,
        fileName: "kuranote_20261220.xlsx",
        id: "00000000-0000-4000-8000-000000000072",
        source: "excel",
        successCount: 342,
        totalCount: 342,
      }),
      makeFinishedImportJobView({
        createdAt: "2026-12-20T07:30:00.000Z",
        fileName: "随手记_样本.xlsx",
        id: "00000000-0000-4000-8000-000000000073",
      }),
      makeImportJobView({
        createdAt: "2026-12-18T01:12:00.000Z",
        failureCount: 0,
        fileName: "测试导入.xlsx",
        id: "00000000-0000-4000-8000-000000000074",
        source: "excel",
        status: "stopped",
        successCount: 40,
        totalCount: 80,
      }),
      makeFinishedImportJobView({
        createdAt: "2026-12-15T01:12:00.000Z",
        details: [],
        failureCount: 0,
        fileName: "导错了.xlsx",
        id: "00000000-0000-4000-8000-000000000075",
        source: "excel",
        undoneAt: "2026-12-15T02:00:00.000Z",
      }),
    ],
    now: new Date("2026-12-21T03:00:00.000Z"),
  },
} satisfies Meta<typeof ImportJobHistoryTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "导入记录" };

export const Empty: Story = { name: "没有导入", args: { jobs: [] } };
