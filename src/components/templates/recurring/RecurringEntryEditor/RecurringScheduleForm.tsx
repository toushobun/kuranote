"use client";

import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import EventRepeatRoundedIcon from "@mui/icons-material/EventRepeatRounded";
import FlagRoundedIcon from "@mui/icons-material/FlagRounded";
import NotificationsActiveRoundedIcon from "@mui/icons-material/NotificationsActiveRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { InlineLoading } from "atoms/ui/InlineLoading/InlineLoading";
import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import { routePaths } from "config/paths";
import { recurringMessages as m } from "config/recurringMessages";
import { appZIndex } from "theme/zIndex";
import {
  recurringDueActions,
  recurringFrequencies,
  recurringHolidayCountries,
  type RecurringSchedule,
  type RecurringTemplate,
} from "internal/recurring";
import { useBackgroundTask } from "lib/react/useBackgroundTask";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { FailureFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import {
  SettingsEntryButton,
  SettingsEntryGroupCard,
} from "organisms/settings/SettingsEntryList/SettingsEntryList";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { formatAmount } from "utils/accounts";
import {
  formatDueDateLong,
  formatScheduleDate,
  formatYearMonth,
} from "utils/recurring/recurringFormat";
import {
  changeRecurringFrequency,
  monthEndDate,
  monthStartDate,
  yearMonthOf,
} from "utils/recurring/recurringScheduleDraft";
import {
  summarizeRecurringTemplate,
  type RecurringTemplateLookups,
} from "utils/recurring/recurringTemplateSummary";

import type {
  RecurringEntryDraft,
  RecurringEntryEditorProps,
} from "./RecurringEntryEditor";
import { RecurringDateDrawer } from "./RecurringDateDrawer";
import { MonthPicker, OptionList, OptionRow } from "./RecurringPickers";

type Drawer = "country" | "date" | "dueAction" | "end" | "frequency" | "start";

type RecurringScheduleFormProps = Pick<
  RecurringEntryEditorProps,
  "deleteAction" | "entry" | "previewAction" | "saveAction"
> & {
  draft: RecurringEntryDraft & { template: RecurringTemplate };
  lookups: RecurringTemplateLookups;
  onChange: (
    update: (current: RecurringEntryDraft) => RecurringEntryDraft,
  ) => void;
  onEditContent: () => void;
  today: string;
};

function draftKey(
  draft: Omit<RecurringEntryDraft, "template"> & {
    template: RecurringTemplate | null;
  },
) {
  return JSON.stringify([draft.dueAction, draft.schedule, draft.template]);
}

/** 「什么时候」：规则各行点开抽屉修改，下方显示接下来几次的日期。 */
export function RecurringScheduleForm(props: RecurringScheduleFormProps) {
  const { draft, entry, onChange, today } = props;
  const { schedule } = draft;
  const router = useRouter();
  const confirm = useConfirmDialog();
  const [drawer, setDrawer] = useState<Drawer | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialKey] = useState(() => (entry ? draftKey(entry) : null));
  const upcoming = useUpcomingDates(schedule, props.previewAction);

  const setSchedule = (patch: Partial<RecurringSchedule>) =>
    onChange((current) => ({
      ...current,
      schedule: { ...current.schedule, ...patch },
    }));
  const choose = (apply: () => void) => {
    apply();
    setDrawer(null);
  };

  async function persist() {
    setSaving(true);
    const result = await props.saveAction(entry?.id ?? null, draft);
    setSaving(false);
    if (result.error) {
      setError(result.error);
      return false;
    }
    guard.markSaved();
    return true;
  }

  const guard = useUnsavedChangesGuard({
    disabled: saving,
    isDirty: initialKey === null || draftKey(draft) !== initialKey,
    saveFormId: null,
    saveOnLeave: persist,
  });

  async function save() {
    if (await persist()) router.push(routePaths.recurring);
  }

  async function remove() {
    if (!entry) return;
    const removed = await confirm({
      action: async () => (await props.deleteAction(entry.id)).error ?? null,
      cancelLabel: m.cancel,
      confirmLabel: m.delete,
      title: m.deleteConfirmTitle,
      tone: "delete",
    });
    if (!removed) return;
    guard.markSaved();
    router.push(routePaths.recurring);
  }

  const start = yearMonthOf(schedule.startDate);
  const end = schedule.endDate ? yearMonthOf(schedule.endDate) : null;
  const currentMonth = yearMonthOf(today);
  const monthIndex = (value: { month: number; year: number }) =>
    value.year * 12 + value.month;

  return (
    <SettingsPageLayout
      back={{ href: routePaths.recurring, label: m.backToList }}
      title={entry ? m.editTitle : m.createTitle}
    >
      <Stack spacing={2.5}>
        <Section title={m.contentSection}>
          <ContentCard
            lookups={props.lookups}
            onClick={props.onEditContent}
            template={draft.template}
          />
        </Section>
        <Section title={m.scheduleSection}>
          <SettingsEntryGroupCard label={m.scheduleLabel}>
            <SettingsEntryButton
              icon={EventRepeatRoundedIcon}
              isLast={false}
              label={m.frequency}
              onClick={() => setDrawer("frequency")}
              trailing={m.frequencies[schedule.frequency]}
            />
            <SettingsEntryButton
              icon={CalendarMonthRoundedIcon}
              isLast={false}
              label={m.date}
              onClick={() => setDrawer("date")}
              trailing={formatScheduleDate(schedule)}
            />
            <SettingsEntryButton
              icon={FlagRoundedIcon}
              isLast={false}
              label={m.holidayCountry}
              onClick={() => setDrawer("country")}
              trailing={m.holidayCountries[schedule.holidayCountry]}
            />
            <SettingsEntryButton
              icon={NotificationsActiveRoundedIcon}
              isLast={false}
              label={m.dueAction}
              onClick={() => setDrawer("dueAction")}
              trailing={m.dueActions[draft.dueAction]}
            />
            <SettingsEntryButton
              icon={PlayArrowRoundedIcon}
              isLast={false}
              label={m.start}
              onClick={() => setDrawer("start")}
              trailing={formatYearMonth(schedule.startDate)}
            />
            <SettingsEntryButton
              icon={StopRoundedIcon}
              isLast
              label={m.end}
              onClick={() => setDrawer("end")}
              trailing={
                schedule.endDate ? formatYearMonth(schedule.endDate) : m.noEnd
              }
            />
          </SettingsEntryGroupCard>
        </Section>
        <Section title={m.upcomingSection}>
          <DataItemCard>
            {upcoming.loading && upcoming.dates.length === 0 ? (
              <InlineLoading />
            ) : (
              <Stack spacing={1}>
                {upcoming.dates.map((date) => (
                  <Stack
                    direction="row"
                    key={date}
                    spacing={1}
                    sx={{ alignItems: "center" }}
                  >
                    <CalendarMonthRoundedIcon
                      sx={{ color: "text.secondary", fontSize: 18 }}
                    />
                    <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
                      {formatDueDateLong(date, currentMonth.year)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            )}
          </DataItemCard>
        </Section>
        <PrimaryActionButton
          fullWidth
          onClick={() => void save()}
          pending={saving}
          pendingLabel={m.saving}
        >
          {m.save}
        </PrimaryActionButton>
        {entry ? (
          <Button color="error" onClick={() => void remove()}>
            {m.delete}
          </Button>
        ) : null}
      </Stack>

      <OptionDrawer
        onClose={() => setDrawer(null)}
        open={drawer === "frequency"}
        title={m.frequency}
      >
        {recurringFrequencies.map((frequency) => (
          <OptionRow
            key={frequency}
            label={m.frequencies[frequency]}
            onSelect={() =>
              choose(() =>
                onChange((current) => ({
                  ...current,
                  schedule: changeRecurringFrequency(
                    current.schedule,
                    frequency,
                    today,
                  ),
                })),
              )
            }
            selected={schedule.frequency === frequency}
          />
        ))}
      </OptionDrawer>
      <RecurringDateDrawer
        onClose={() => setDrawer(null)}
        onConfirm={(next) => choose(() => setSchedule(next))}
        open={drawer === "date"}
        schedule={schedule}
      />
      <OptionDrawer
        onClose={() => setDrawer(null)}
        open={drawer === "country"}
        title={m.holidayCountry}
      >
        {recurringHolidayCountries.map((country) => (
          <OptionRow
            key={country}
            label={m.holidayCountries[country]}
            onSelect={() =>
              choose(() => setSchedule({ holidayCountry: country }))
            }
            selected={schedule.holidayCountry === country}
          />
        ))}
      </OptionDrawer>
      <OptionDrawer
        onClose={() => setDrawer(null)}
        open={drawer === "dueAction"}
        title={m.dueAction}
      >
        {recurringDueActions.map((dueAction) => (
          <OptionRow
            key={dueAction}
            label={m.dueActions[dueAction]}
            onSelect={() =>
              choose(() => onChange((current) => ({ ...current, dueAction })))
            }
            selected={draft.dueAction === dueAction}
          />
        ))}
      </OptionDrawer>
      <BottomEditorDrawer
        closeLabel={m.close}
        zIndex={appZIndex.bottomSheet}
        onClose={() => setDrawer(null)}
        open={drawer === "start"}
        title={m.start}
      >
        <Stack sx={{ pb: 2 }}>
          <MonthPicker
            isDisabled={(year, month) => {
              const index = monthIndex({ month, year });
              return (
                index !== monthIndex(start) &&
                (index < monthIndex(currentMonth) ||
                  (end !== null && index > monthIndex(end)))
              );
            }}
            onSelect={(year, month) =>
              choose(() =>
                setSchedule({ startDate: monthStartDate(year, month) }),
              )
            }
            selected={start}
          />
        </Stack>
      </BottomEditorDrawer>
      <BottomEditorDrawer
        closeLabel={m.close}
        zIndex={appZIndex.bottomSheet}
        onClose={() => setDrawer(null)}
        open={drawer === "end"}
        title={m.end}
      >
        <Stack spacing={2} sx={{ pb: 2 }}>
          <OptionList>
            <OptionRow
              label={m.noEnd}
              onSelect={() => choose(() => setSchedule({ endDate: null }))}
              selected={end === null}
            />
          </OptionList>
          <MonthPicker
            isDisabled={(year, month) =>
              monthIndex({ month, year }) < monthIndex(start)
            }
            onSelect={(year, month) =>
              choose(() => setSchedule({ endDate: monthEndDate(year, month) }))
            }
            selected={end}
          />
        </Stack>
      </BottomEditorDrawer>

      <FailureFeedbackDialog
        description={error ?? ""}
        onClose={() => setError(null)}
        open={error !== null}
        title={m.saveFailed}
      />
      <UnsavedChangesDialog {...guard.dialogProps} />
    </SettingsPageLayout>
  );
}

/** 规则变了就重新算接下来几次（节假日数据在服务端）。 */
function useUpcomingDates(
  schedule: RecurringSchedule,
  previewAction: RecurringEntryEditorProps["previewAction"],
) {
  const [dates, setDates] = useState<string[]>([]);
  const [loading, runTask] = useBackgroundTask();
  const latest = useRef(0);
  const key = JSON.stringify(schedule);
  useEffect(() => {
    const request = (latest.current += 1);
    void runTask(async () => {
      const next = await previewAction(JSON.parse(key) as RecurringSchedule);
      if (latest.current === request) setDates(next);
    });
  }, [key, previewAction, runTask]);
  return { dates, loading };
}

function Section({ children, title }: { children: ReactNode; title: string }) {
  return (
    <Stack aria-label={title} component="section" spacing={1}>
      <Typography sx={{ fontWeight: 800, px: 0.5 }}>{title}</Typography>
      {children}
    </Stack>
  );
}

function ContentCard({
  lookups,
  onClick,
  template,
}: {
  lookups: RecurringTemplateLookups;
  onClick: () => void;
  template: RecurringTemplate;
}) {
  const summary = summarizeRecurringTemplate(template, lookups);
  return (
    <DataItemCard disablePadding>
      <ButtonBase onClick={onClick} sx={contentButtonSx}>
        <EntityAvatar
          iconUrl={summary.avatar.iconUrl}
          kind={summary.avatar.kind}
          name={summary.avatar.name}
          size={44}
          toneKey={summary.avatar.toneKey}
        />
        <Typography noWrap sx={{ flex: 1, fontSize: 15, fontWeight: 800 }}>
          {summary.title}
        </Typography>
        <Typography sx={{ flexShrink: 0, fontSize: 15, fontWeight: 800 }}>
          {formatAmount(summary.amount, summary.currency)}
        </Typography>
      </ButtonBase>
    </DataItemCard>
  );
}

function OptionDrawer({
  children,
  onClose,
  open,
  title,
}: {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  title: string;
}) {
  return (
    <BottomEditorDrawer
      closeLabel={m.close}
      zIndex={appZIndex.bottomSheet}
      onClose={onClose}
      open={open}
      title={title}
    >
      <Stack sx={{ pb: 2 }}>
        <OptionList>{children}</OptionList>
      </Stack>
    </BottomEditorDrawer>
  );
}

const contentButtonSx = {
  alignItems: "center",
  display: "flex",
  gap: 1.3,
  p: dataItemCardPadding,
  textAlign: "left",
  width: "100%",
} as const;
