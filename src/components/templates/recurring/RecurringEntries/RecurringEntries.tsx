"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";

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
  recurringOccurrenceFields,
  type RecurringEntryView,
} from "internal/recurring";
import { EmptyState } from "molecules/ui/EmptyState";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { useTransactionSaveQueueItems } from "organisms/transactions/TransactionSaveQueue/TransactionSaveQueueProvider";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import {
  SettingsPageLayout,
  settingsPageActionButtonSx,
} from "templates/layout/SettingsPageLayout";
import { designTokens } from "theme/theme";
import type { ActionState } from "types/actions";
import { formatAmount } from "utils/accounts";
import {
  formatDueDateShort,
  formatSchedule,
} from "utils/recurring/recurringFormat";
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

type PendingItem = { dueDate: string; entry: RecurringEntryView };

/** 本机还在上传的记一笔里，从待记账打开的那些（上传完成前先不显示在待记账里）。 */
function useQueuedOccurrenceKeys() {
  const items = useTransactionSaveQueueItems();
  return useMemo(() => {
    const keys = new Set<string>();
    for (const item of items) {
      const fields = new Map(item.fields);
      const id = fields.get(recurringOccurrenceFields.entryId);
      const dueDate = fields.get(recurringOccurrenceFields.dueDate);
      if (id && dueDate) keys.add(`${id}:${dueDate}`);
    }
    return keys;
  }, [items]);
}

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

/** 名称：自己起的名字，没有时用商家或账户。 */
function entryTitle(entry: RecurringEntryView, title: string) {
  return entry.name ?? title;
}

/** 定期记账列表（#1350）：上面是到期待记的，下面按「自动记下」「提醒我记账」分开。 */
export function RecurringEntriesTemplate({
  canWrite,
  entries,
  lookups,
  skipAction,
}: RecurringEntriesTemplateProps) {
  const queuedKeys = useQueuedOccurrenceKeys();
  const doneFeedback = useDoneFeedback();
  const pending = entries
    .flatMap((entry) =>
      entry.pendingDates.map((dueDate): PendingItem => ({ dueDate, entry })),
    )
    .filter((item) => !queuedKeys.has(`${item.entry.id}:${item.dueDate}`))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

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
          {entryTitle(entry, summary.title)}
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
  item: PendingItem;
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
      <Stack direction="row" spacing={1.3} sx={{ alignItems: "center" }}>
        <EntityAvatar
          iconUrl={summary.avatar.iconUrl}
          kind={summary.avatar.kind}
          name={summary.avatar.name}
          size={40}
          toneKey={summary.avatar.toneKey}
        />
        <Stack sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={titleSx}>
            {entryTitle(item.entry, summary.title)}
          </Typography>
          <Typography noWrap sx={secondarySx}>
            {formatDueDateShort(item.dueDate)}
          </Typography>
        </Stack>
        {canWrite ? (
          <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
            <Button
              onClick={skip}
              size="small"
              sx={{ color: "text.secondary", minWidth: 0 }}
            >
              {translate("recurring.skip")}
            </Button>
            <Button
              href={recurringPendingEntryHref({
                dueDate: item.dueDate,
                method:
                  item.entry.template.type === "transfer"
                    ? "transfer"
                    : "merchant",
                recurringEntryId: item.entry.id,
              })}
              size="small"
              sx={recordButtonSx}
              variant="contained"
            >
              {translate("recurring.record")}
            </Button>
          </Stack>
        ) : null}
      </Stack>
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

const recordButtonSx = {
  borderRadius: `${designTokens.radius.full}px`,
  fontWeight: 800,
  px: 2,
  whiteSpace: "nowrap",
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
