import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { cardEntry, recurringLookups, rentEntry } from "../recurringFixtures";
import { RecurringEntriesTemplate } from "./RecurringEntries";

const meta = {
  args: {
    canWrite: true,
    entries: [cardEntry, rentEntry],
    lookups: recurringLookups,
    skipAction: async () => ({}),
  },
  component: RecurringEntriesTemplate,
  parameters: { layout: "fullscreen" },
  title: "Templates/Recurring/RecurringEntries",
} satisfies Meta<typeof RecurringEntriesTemplate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = { args: { entries: [] } };
