import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ConfirmDialogProvider } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";

import { SettingsTemporaryMemoTemplate } from "./SettingsTemporaryMemo";

const meta = {
  title: "Templates/Settings/SettingsTemporaryMemoTemplate",
  component: SettingsTemporaryMemoTemplate,
  decorators: [
    (Story) => (
      <ConfirmDialogProvider>
        <Story />
      </ConfirmDialogProvider>
    ),
  ],
  args: {
    view: {
      content: "要搬到新手机的数据，压缩包在下面。",
      files: [
        {
          byteSize: 48 * 1024 * 1024,
          contentType: "application/zip",
          createdAt: "2026-12-16T09:00:00Z",
          fileName: "随手记导出_2026-12.zip",
          id: "11111111-1111-4111-8111-111111111111",
        },
        {
          byteSize: 820 * 1024,
          contentType: "image/jpeg",
          createdAt: "2026-12-16T08:00:00Z",
          fileName: "小票.jpg",
          id: "22222222-2222-4222-8222-222222222222",
        },
      ],
    },
  },
} satisfies Meta<typeof SettingsTemporaryMemoTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "临时备忘录 / 有文字和文件",
};

export const Empty: Story = {
  name: "临时备忘录 / 空状态",
  args: { view: { content: "", files: [] } },
};
