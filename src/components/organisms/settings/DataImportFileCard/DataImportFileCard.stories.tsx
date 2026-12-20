import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { DataImportFileCard } from "./DataImportFileCard";

const meta = {
  title: "Organisms/Settings/DataImportFileCard",
  component: DataImportFileCard,
  args: {
    description:
      "在随手记 App 里导出 Excel 文件（可以带图片），选择后会自动检查。",
    disabled: false,
    fileName: null,
    isChecking: false,
    onFileChange: () => {},
  },
} satisfies Meta<typeof DataImportFileCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { name: "未选择文件" };
export const Checking: Story = {
  name: "检查中",
  args: { fileName: "随手记家庭账本20261219.xlsx", isChecking: true },
};
export const Selected: Story = {
  name: "已选择",
  args: { fileName: "随手记家庭账本20261219.xlsx" },
};
export const FileError: Story = {
  name: "文件错误",
  args: {
    error: "文件无法解析，请确认文件未损坏且是有效的 Excel 文件。",
    fileName: "a.xlsx",
  },
};
