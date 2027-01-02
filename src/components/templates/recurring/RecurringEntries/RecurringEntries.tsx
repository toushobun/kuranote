"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { CreateButton } from "atoms/ui/CreateButton";
import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import {
  recurringDoneParam,
  recurringEditHref,
  type RecurringDone,
  recurringPendingEntryHref,
  routePaths,
} from "config/paths";
import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";
import {
  recurringDueActions,
  type RecurringEntryView,
} from "internal/recurring";
import { EmptyState } from "molecules/ui/EmptyState";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { RecurringPendingRow } from "organisms/recurring/RecurringPendingRow";
import { useQueuedRecurringOccurrenceKeys } from "organisms/recurring/useQueuedRecurringOccurrences";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import {
  SettingsPageLayout,
  settingsPageActionButtonSx,
} from "templates/layout/SettingsPageLayout";
import type { ActionState } from "types/actions";
import { formatAmount } from "utils/accounts";
import {
  formatDueDateShort,
  formatSchedule,
} from "utils/recurring/recurringFormat";
import {
  listRecurringPendingItems,
  recurringEntryMethod,
  recurringEntryTitle,
  recurringOccurrenceKey,
  type RecurringPendingItem,
} from "utils/recurring/recurringPending";
import {
  summarizeRecurringTemplate,
  type RecurringTemplateLookups,
} from "utils/recurring/recurringTemplateSummary";

type RecurringEntriesTemplateProps = {
  canWrite: boolean;
  entries: RecurringEntryView[];
  lookups: RecurringTemplateLookups;
  skipAction: (id: string, dueDate: string) => Promise<ActionState>;
};

const doneTitles: Record<RecurringDone, string> = translatedMessages({
  deleted: "recurring.deleteSuccess",
  saved: "recurring.saveSuccess",
});

/** 从编辑页保存 / 删除回来时提示结果，并从网址去掉标记（刷新不再提示）。 */
function useDoneFeedback() {
  const router = useRouter();
  const pathname = usePathname();
  const done = useSearchParams().get(recurringDoneParam);
  const [seen, setSeen] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  if (done !== seen) {
    setSeen(done);
    if (done && done in doneTitles) setTitle(doneTitles[done as RecurringDone]);
  }
  useEffect(() => {
    if (done) router.replace(pathname, { scroll: false });
  }, [done, pathname, router]);
  return { close: () => setTitle(null), title };
}

/** 定期记账列表（#1350）：上面是到期待记的，下面按「自动记下」「提醒我记账」分开。 */
export function RecurringEntriesTemplate({
  canWrite,
  entries,
  lookups,
  skipAction,
}: RecurringEntriesTemplateProps) {
  const queuedKeys = useQueuedRecurringOccurrenceKeys();
  const doneFeedback = useDoneFeedback();
  const pending = listRecurringPendingItems(entries).filter(
    (item) =>
      !queuedKeys.has(recurringOccurrenceKey(item.entry.id, item.dueDate)),
  );

  return (
    <SettingsPageLayout
      stickyHeader
      action={canWrite ? <RecurringCreateButton /> : null}
      back={{
        href: routePaths.dashboard,
        label: translate("recurring.backToHome"),
      }}
      title={translate("recurring.title")}
    >
      {entries.length === 0 ? (
        <EmptyState title={translate("recurring.empty")} />
      ) : (
        <Stack spacing={2.5}>
          {pending.length > 0 ? (
            <RecurringSection title={translate("recurring.pendingSection")}>
              <DataItemCardList>
                {pending.map((item) => (
                  <PendingRow
                    canWrite={canWrite}
                    item={item}
                    key={`${item.entry.id}:${item.dueDate}`}
                    lookups={lookups}
                    skipAction={skipAction}
                  />
                ))}
              </DataItemCardList>
            </RecurringSection>
          ) : null}
          {recurringDueActions.map((dueAction) => {
            const group = entries.filter(
              (entry) => entry.dueAction === dueAction,
            );
            return group.length > 0 ? (
              <RecurringSection
                key={dueAction}
                title={translate(`recurring.dueActions.${dueAction}`)}
              >
                <DataItemCardList>
                  {group.map((entry) => (
                    <EntryRow entry={entry} key={entry.id} lookups={lookups} />
                  ))}
                </DataItemCardList>
              </RecurringSection>
            ) : null;
          })}
        </Stack>
      )}
      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        onClose={doneFeedback.close}
        open={doneFeedback.title !== null}
        title={doneFeedback.title ?? ""}
      />
    </SettingsPageLayout>
  );
}

function RecurringSection({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <Stack aria-label={title} component="section" spacing={1}>
      <Typography sx={{ fontWeight: 800, px: 0.5 }}>{title}</Typography>
      {children}
    </Stack>
  );
}

function EntryRow({
  entry,
  lookups,
}: {
  entry: RecurringEntryView;
  lookups: RecurringTemplateLookups;
}) {
  const summary = summarizeRecurringTemplate(entry.template, lookups);
  const detail = [
    formatSchedule(entry.schedule),
    entry.name ? summary.title : summary.detail,
  ]
    .filter(Boolean)
    .join(" · ");
  const content = (
    <>
      <EntityAvatar
        iconUrl={summary.avatar.iconUrl}
        kind={summary.avatar.kind}
        name={summary.avatar.name}
        size={40}
        toneKey={summary.avatar.toneKey}
      />
      <Stack sx={{ flex: 1, minWidth: 0, textAlign: "left" }}>
        <Typography noWrap sx={titleSx}>
          {recurringEntryTitle(entry, summary)}
        </Typography>
        <Typography noWrap sx={secondarySx}>
          {detail}
        </Typography>
      </Stack>
      <Stack sx={{ alignItems: "flex-end", flexShrink: 0 }}>
        <Typography sx={amountSx}>
          {formatAmount(summary.amount, summary.currency)}
        </Typography>
        {!entry.enabled ? (
          <Typography sx={secondarySx}>
            {translate("recurring.disabledBadge")}
          </Typography>
        ) : entry.nextDueDate ? (
          <Typography sx={secondarySx}>
            {formatDueDateShort(entry.nextDueDate)}
          </Typography>
        ) : null}
      </Stack>
    </>
  );
  return (
    <DataItemCard
      disablePadding
      sx={entry.enabled ? undefined : disabledCardSx}
    >
      {entry.canEdit ? (
        <NavigationFeedbackLink href={recurringEditHref(entry.id)} sx={rowSx}>
          {content}
        </NavigationFeedbackLink>
      ) : (
        <Box sx={rowSx}>{content}</Box>
      )}
    </DataItemCard>
  );
}

function PendingRow({
  canWrite,
  item,
  lookups,
  skipAction,
}: {
  canWrite: boolean;
  item: RecurringPendingItem;
  lookups: RecurringTemplateLookups;
  skipAction: RecurringEntriesTemplateProps["skipAction"];
}) {
  const confirm = useConfirmDialog();
  const summary = summarizeRecurringTemplate(item.entry.template, lookups);

  function skip() {
    void confirm({
      action: async () =>
        (await skipAction(item.entry.id, item.dueDate)).error ?? null,
      cancelLabel: translate("recurring.cancel"),
      confirmLabel: translate("recurring.skipConfirmLabel"),
      title: translate("recurring.skipConfirmTitle"),
    });
  }

  return (
    <DataItemCard sx={pendingCardSx}>
      <RecurringPendingRow
        avatar={summary.avatar}
        onSkip={skip}
        recordHref={
          canWrite
            ? recurringPendingEntryHref({
                dueDate: item.dueDate,
                method: recurringEntryMethod(item.entry),
                recurringEntryId: item.entry.id,
              })
            : null
        }
        secondary={formatDueDateShort(item.dueDate)}
        title={recurringEntryTitle(item.entry, summary)}
      />
    </DataItemCard>
  );
}

const rowSx = {
  alignItems: "center",
  display: "flex",
  gap: 1.3,
  justifyContent: "flex-start",
  p: dataItemCardPadding,
  width: "100%",
} as const;

const titleSx = { fontSize: 15, fontWeight: 800 } as const;
const secondarySx = { color: "text.secondary", fontSize: 12.5 } as const;
const amountSx = { fontSize: 15, fontWeight: 800 } as const;

const disabledCardSx = { opacity: 0.55 } as const;

const pendingCardSx = {
  borderColor: "primary.main",
} as const;

/** 定期记账列表右上角的「新增」；加载画面里也直接显示。 */
export function RecurringCreateButton() {
  return (
    <CreateButton
      href={routePaths.recurringNew}
      size="small"
      sx={settingsPageActionButtonSx}
    >
      {translate("recurring.create")}
    </CreateButton>
  );
}
