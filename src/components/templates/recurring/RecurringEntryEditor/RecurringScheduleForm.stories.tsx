import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { cardEntry, recurringLookups } from "../recurringFixtures";
import type { RecurringEntryDraft } from "./RecurringEntryEditor";
import { RecurringScheduleForm } from "./RecurringScheduleForm";

function ScheduleFormDemo() {
  const [draft, setDraft] = useState<RecurringEntryDraft>({
    dueAction: cardEntry.dueAction,
    schedule: cardEntry.schedule,
    template: cardEntry.template,
  });
  return (
    <RecurringScheduleForm
      deleteAction={async () => ({})}
      draft={{ ...draft, template: cardEntry.template }}
      entry={cardEntry}
      lookups={recurringLookups}
      onChange={setDraft}
      onEditContent={() => {}}
      previewAction={async () => ["2026-12-28", "2027-01-27", "2027-03-01"]}
      saveAction={async () => ({ success: "ok" })}
      today="2026-12-23"
    />
  );
}

const meta = {
  component: ScheduleFormDemo,
  parameters: { layout: "fullscreen" },
  title: "Templates/Recurring/RecurringScheduleForm",
} satisfies Meta<typeof ScheduleFormDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
