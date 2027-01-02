"use client";

import Box from "@mui/material/Box";
import MuiLink from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";

import { recurringPendingEntryHref, routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { SectionCard } from "molecules/ui/SectionCard";
import { RecurringPendingRow } from "organisms/recurring/RecurringPendingRow";
import { designTokens } from "theme/theme";
import { formatAmount } from "utils/accounts";
import { formatDueDateShort } from "utils/recurring/recurringFormat";
import {
  recurringOccurrenceKey,
  type RecurringReminder,
} from "utils/recurring/recurringPending";

/** 首页最多显示的待记账条数，其余进定期记账看。 */
export const dashboardRecurringReminderLimit = 2;

type DashboardRecurringRemindersProps = {
  reminders: readonly RecurringReminder[];
};

/** 首页「待记账」：到期还没记的定期记账，可直接记一笔；没有时不显示。 */
export function DashboardRecurringReminders({
  reminders,
}: DashboardRecurringRemindersProps) {
  if (reminders.length === 0) return null;
  const title = translate("dashboardUi.DashboardRecurringReminders.title");
  const rest = reminders.length - dashboardRecurringReminderLimit;

  return (
    <Stack aria-label={title} component="section" spacing={1}>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between" }}
      >
        <Typography sx={{ fontSize: 15, fontWeight: 900 }}>
          {title} {reminders.length}
        </Typography>
        <MuiLink component={Link} href={routePaths.recurring} sx={linkSx}>
          {translate("dashboardUi.DashboardRecurringReminders.manage")}
        </MuiLink>
      </Stack>
      <SectionCard
        sx={{ borderRadius: `${designTokens.radius.lg}px`, px: 1.2, py: 0 }}
      >
        <Stack divider={<Box sx={dividerSx} />}>
          {reminders
            .slice(0, dashboardRecurringReminderLimit)
            .map((reminder) => (
              <Box
                key={recurringOccurrenceKey(reminder.entryId, reminder.dueDate)}
                sx={{ py: 1.1 }}
              >
                <RecurringPendingRow
                  avatar={reminder.avatar}
                  recordHref={recurringPendingEntryHref({
                    dueDate: reminder.dueDate,
                    method: reminder.method,
                    recurringEntryId: reminder.entryId,
                    returnTo: routePaths.dashboard,
                  })}
                  secondary={reminderDetail(reminder)}
                  title={reminder.title}
                />
              </Box>
            ))}
          {rest > 0 ? (
            <MuiLink
              component={Link}
              href={routePaths.recurring}
              sx={{ ...linkSx, display: "block", py: 1, textAlign: "center" }}
            >
              {translate("dashboardUi.DashboardRecurringReminders.more", {
                count: String(rest),
              })}
            </MuiLink>
          ) : null}
        </Stack>
      </SectionCard>
    </Stack>
  );
}

function reminderDetail(reminder: RecurringReminder) {
  const amount =
    reminder.amount === null
      ? translate("dashboardUi.DashboardRecurringReminders.pendingAmount")
      : formatAmount(reminder.amount, reminder.currency);
  return `${formatDueDateShort(reminder.dueDate)} · ${amount}`;
}

const linkSx = {
  color: "text.secondary",
  fontSize: 12,
  fontWeight: 800,
  textDecoration: "none",
} as const;

const dividerSx = { borderTop: "1px solid", borderColor: "divider" } as const;
