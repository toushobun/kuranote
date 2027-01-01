"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import DriveFileRenameOutlineRoundedIcon from "@mui/icons-material/DriveFileRenameOutlineRounded";
import EventRepeatRoundedIcon from "@mui/icons-material/EventRepeatRounded";
import FlagRoundedIcon from "@mui/icons-material/FlagRounded";
import NotificationsActiveRoundedIcon from "@mui/icons-material/NotificationsActiveRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import PowerSettingsNewRoundedIcon from "@mui/icons-material/PowerSettingsNewRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import Box from "@mui/material/Box";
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
import { recurringListDoneHref, routePaths } from "config/paths";
import { recurringMessages as m } from "config/recurringMessages";
import {
  isCompleteRecurringTemplate,
  recurringDueActions,
  recurringFrequencies,
  recurringHolidayCountries,
  type RecurringSchedule,
} from "internal/recurring";
import { useBackgroundTask } from "lib/react/useBackgroundTask";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { FailureFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import {
  SettingsEntryButton,
  SettingsEntryGroupCard,
  SettingsSwitchEntry,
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
  type RecurringTemplateSummary,
} from "utils/recurring/recurringTemplateSummary";

import type {
  RecurringEntryDraft,
  RecurringEntryEditorProps,
} from "./RecurringEntryEditor";
import { RecurringDateDrawer } from "./RecurringDateDrawer";
import { RecurringNameDrawer } from "./RecurringNameDrawer";
import {
  ChoiceGrid,
  MonthPicker,
  OptionList,
  OptionRow,
} from "./RecurringPickers";

type Drawer =
  | "autoTime"
  | "country"
  | "date"
  | "dueAction"
  | "end"
  | "frequency"
  | "name"
  | "start";

const hourOptions = Array.from({ length: 24 }, (_, hour) => ({
  label: m.hourLabel(hour),
  value: hour,
}));

type RecurringScheduleFormProps = Pick<
  RecurringEntryEditorProps,
  "deleteAction" | "entry" | "previewAction" | "saveAction"
> & {
  draft: RecurringEntryDraft;
  /** 打开页面时的内容：和它一样就算没改，可以直接返回。 */
  initialDraft: RecurringEntryDraft;
  lookups: RecurringTemplateLookups;
  onChange: (
    update: (current: RecurringEntryDraft) => RecurringEntryDraft,
  ) => void;
  onEditContent: () => void;
  today: string;
};

function draftKey(draft: RecurringEntryDraft) {
  return JSON.stringify([
    draft.name,
    draft.enabled,
    draft.dueAction,
    draft.autoTime,
    draft.schedule,
    draft.template,
  ]);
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

  const summary = draft.template
    ? summarizeRecurringTemplate(draft.template, props.lookups)
    : null;

  async function persist() {
    const template = draft.template;
    if (!template) {
      setError(m.contentRequired);
      return false;
    }
    if (draft.dueAction === "auto" && !isCompleteRecurringTemplate(template)) {
      setError(m.autoIncomplete);
      return false;
    }
    setSaving(true);
    const result = await props.saveAction(entry?.id ?? null, {
      ...draft,
      template,
    });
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
    isDirty: draftKey(draft) !== draftKey(props.initialDraft),
    saveFormId: null,
    saveOnLeave: persist,
  });

  async function save() {
    if (await persist()) router.push(recurringListDoneHref("saved"));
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
    router.push(recurringListDoneHref("deleted"));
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
          <ContentCard onClick={props.onEditContent} summary={summary} />
          <SettingsEntryGroupCard label={m.contentSection}>
            <SettingsEntryButton
              icon={DriveFileRenameOutlineRoundedIcon}
              isLast={false}
              label={m.name}
              onClick={() => setDrawer("name")}
              trailing={draft.name ?? summary?.title ?? ""}
            />
            <SettingsSwitchEntry
              checked={draft.enabled}
              icon={PowerSettingsNewRoundedIcon}
              isLast
              label={m.enabled}
              onChange={(enabled) =>
                onChange((current) => ({ ...current, enabled }))
              }
            />
          </SettingsEntryGroupCard>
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
            {draft.dueAction === "auto" ? (
              <SettingsEntryButton
                icon={ScheduleRoundedIcon}
                isLast={false}
                label={m.autoTime}
                onClick={() => setDrawer("autoTime")}
                trailing={draft.autoTime}
              />
            ) : null}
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
        <RecurringEditorActions
          onDelete={entry ? () => void remove() : undefined}
          onSave={() => void save()}
          saving={saving}
        />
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
        onClose={() => setDrawer(null)}
        open={drawer === "autoTime"}
        title={m.autoTime}
      >
        <Stack sx={{ pb: 2 }}>
          <ChoiceGrid
            ariaLabel={m.autoTime}
            columns={4}
            onChange={(hour) =>
              choose(() =>
                onChange((current) => ({
                  ...current,
                  autoTime: `${String(hour).padStart(2, "0")}:00`,
                })),
              )
            }
            options={hourOptions}
            value={
              draft.autoTime.endsWith(":00")
                ? Number(draft.autoTime.slice(0, 2))
                : null
            }
          />
        </Stack>
      </BottomEditorDrawer>
      <RecurringNameDrawer
        name={draft.name}
        onClose={() => setDrawer(null)}
        onConfirm={(name) =>
          choose(() => onChange((current) => ({ ...current, name })))
        }
        open={drawer === "name"}
        placeholder={summary?.title ?? ""}
      />
      <BottomEditorDrawer
        closeLabel={m.close}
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
  onClick,
  summary,
}: {
  onClick: () => void;
  summary: RecurringTemplateSummary | null;
}) {
  return (
    <DataItemCard disablePadding>
      <ButtonBase onClick={onClick} sx={contentButtonSx}>
        {summary ? (
          <>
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
          </>
        ) : (
          <>
            <Box sx={emptyIconSx}>
              <AddRoundedIcon />
            </Box>
            <Typography
              sx={{
                color: "primary.main",
                flex: 1,
                fontSize: 15,
                fontWeight: 800,
              }}
            >
              {m.contentEmpty}
            </Typography>
          </>
        )}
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

const emptyIconSx = {
  alignItems: "center",
  bgcolor: "action.hover",
  borderRadius: "50%",
  color: "primary.main",
  display: "flex",
  flexShrink: 0,
  height: 44,
  justifyContent: "center",
  width: 44,
} as const;

const contentButtonSx = {
  alignItems: "center",
  display: "flex",
  gap: 1.3,
  p: dataItemCardPadding,
  textAlign: "left",
  width: "100%",
} as const;

/** 定期记账新增 / 编辑页底部的保存与删除（编辑时）；加载画面里也直接显示。 */
export function RecurringEditorActions({
  onDelete,
  onSave,
  saving = false,
  showDelete = Boolean(onDelete),
}: {
  onDelete?: () => void;
  onSave?: () => void;
  saving?: boolean;
  /** 加载画面里不传 onDelete 也要显示删除。 */
  showDelete?: boolean;
}) {
  return (
    <Stack spacing={2.5}>
      <PrimaryActionButton
        fullWidth
        onClick={onSave}
        pending={saving}
        pendingLabel={m.saving}
      >
        {m.save}
      </PrimaryActionButton>
      {showDelete ? (
        <Button color="error" onClick={onDelete}>
          {m.delete}
        </Button>
      ) : null}
    </Stack>
  );
}
