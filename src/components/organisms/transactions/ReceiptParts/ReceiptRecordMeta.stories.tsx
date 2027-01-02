import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Box from "@mui/material/Box";

import { recordMetaFixture } from "test/mocks/transactionRecordMeta";

import { ReceiptPaper } from "./ReceiptPaper";
import { ReceiptRecordMeta } from "./ReceiptRecordMeta";

const meta = {
  title: "Organisms/Transactions/ReceiptParts/ReceiptRecordMeta",
  component: ReceiptRecordMeta,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 390, p: 2 }}>
        <ReceiptPaper>
          <Story />
        </ReceiptPaper>
      </Box>
    ),
  ],
  args: { meta: recordMetaFixture },
} satisfies Meta<typeof ReceiptRecordMeta>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Modified: Story = { name: "多人账本：记录与修改" };

export const NotModified: Story = {
  name: "保存后没再改过",
  args: { meta: { ...recordMetaFixture, updated: null } },
};

export const Imported: Story = {
  name: "随手记导入",
  args: {
    meta: { ...recordMetaFixture, importSource: "suishouji", updated: null },
  },
};

export const SingleMember: Story = {
  name: "单人账本：不写名字",
  args: {
    meta: {
      ...recordMetaFixture,
      createdByName: null,
      updated: {
        at: "2026-12-25T00:12:00.000Z",
        byName: null,
        viaApiToken: false,
      },
    },
  },
};

export const ViaAi: Story = {
  name: "AI 代记，之后自己改过",
  args: {
    meta: {
      ...recordMetaFixture,
      createdViaApiToken: true,
      updated: {
        at: "2026-12-25T00:12:00.000Z",
        byName: "鄧淞文",
        viaApiToken: false,
      },
    },
  },
};

export const ViaAiSingleMember: Story = {
  name: "单人账本：AI 代记",
  args: {
    meta: {
      ...recordMetaFixture,
      createdByName: null,
      createdViaApiToken: true,
      updated: null,
    },
  },
};
