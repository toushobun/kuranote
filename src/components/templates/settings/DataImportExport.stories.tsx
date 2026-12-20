import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { makeImportJobView } from "test/mocks/importJob";

import { DataImportExportTemplate } from "./DataImportExport";

const meta = {
  title: "Templates/Settings/DataImportExportTemplate",
  component: DataImportExportTemplate,
} satisfies Meta<typeof DataImportExportTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "数据导入导出 / 入口页",
};

export const WithRunningJob: Story = {
  name: "数据导入导出 / 正在后台导入",
  args: { runningJob: makeImportJobView() },
};
