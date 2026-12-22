import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { PendingUploadBanner } from "./PendingUploadBanner";
import {
  createStoryQueueEntry,
  StoryTransactionSaveQueue,
} from "./transactionSaveQueue.storyUtils";

const meta = {
  title: "Organisms/Transactions/PendingUploadBanner",
  component: PendingUploadBanner,
} satisfies Meta<typeof PendingUploadBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NeedsAttention: Story = {
  name: "有记录还没上传",
  render: () => (
    <StoryTransactionSaveQueue
      entries={[
        createStoryQueueEntry({ error: "数据有误", status: "rejected" }),
        createStoryQueueEntry({
          attempts: 3,
          createdAt: 1,
          id: "12700000-0000-4000-8000-000000000002",
        }),
      ]}
    >
      <PendingUploadBanner />
    </StoryTransactionSaveQueue>
  ),
};
