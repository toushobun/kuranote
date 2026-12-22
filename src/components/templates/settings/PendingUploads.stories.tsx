import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import {
  createStoryQueueEntry,
  storyPendingItem,
  StoryTransactionSaveQueue,
} from "organisms/transactions/TransactionSaveQueue/transactionSaveQueue.storyUtils";

import { PendingUploadsTemplate } from "./PendingUploads";

const meta = {
  title: "Templates/Settings/PendingUploadsTemplate",
  component: PendingUploadsTemplate,
} satisfies Meta<typeof PendingUploadsTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NeedsActionAndWaiting: Story = {
  name: "需要处理 + 等待上传",
  render: () => (
    <StoryTransactionSaveQueue
      entries={[
        createStoryQueueEntry({
          error: "付款账户「💴 日元现金」已被归档，请换一个账户后重新保存。",
          id: "12700000-0000-4000-8000-000000000011",
          operation: "saveEdit",
          status: "rejected",
          targetRecordId: "00000000-0000-4000-8000-000000009001",
        }),
        createStoryQueueEntry({
          createdAt: 1,
          id: "12700000-0000-4000-8000-000000000012",
          previewItem: { ...storyPendingItem, amount: "498" },
        }),
        createStoryQueueEntry({
          createdAt: 2,
          id: "12700000-0000-4000-8000-000000000013",
          operation: "void",
          previewItem: null,
          targetRecordId: "00000000-0000-4000-8000-000000009002",
        }),
      ]}
    >
      <PendingUploadsTemplate />
    </StoryTransactionSaveQueue>
  ),
};

export const Empty: Story = {
  name: "全部已上传",
  render: () => (
    <StoryTransactionSaveQueue entries={[]}>
      <PendingUploadsTemplate />
    </StoryTransactionSaveQueue>
  ),
};
