"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { translate } from "i18n/translate";
import {
  recurringHolidayShifts,
  type RecurringSchedule,
} from "internal/recurring";
import { pickerDrawerDoneButtonSx } from "molecules/transactions/PickerDrawerHeader/pickerDrawerStyles";
import { BottomEditorDrawer } from "molecules/ui/BottomEditorDrawer/BottomEditorDrawer";
import { SegmentTabs } from "molecules/ui/SegmentTabs";

import {
  ChoiceGrid,
  OptionList,
  OptionRow,
  dayOptions,
  monthOptions,
  weekdayOptions,
} from "./RecurringPickers";

/** 「日期」抽屉：按重复频率选几号 / 星期几 / 几月几号，以及遇休息日怎么调整；点确定才生效。 */
export function RecurringDateDrawer({
  onClose,
  onConfirm,
  open,
  schedule,
}: {
  onClose: () => void;
  onConfirm: (schedule: RecurringSchedule) => void;
  open: boolean;
  schedule: RecurringSchedule;
}) {
  return (
    <BottomEditorDrawer
      closeLabel={translate("recurring.close")}
      onClose={onClose}
      open={open}
      title={translate("recurring.date")}
    >
      {/* 每次打开都从当前规则重新开始。 */}
      {open ? (
        <DateDrawerBody onConfirm={onConfirm} schedule={schedule} />
      ) : null}
    </BottomEditorDrawer>
  );
}

function DateDrawerBody({
  onConfirm,
  schedule,
}: {
  onConfirm: (schedule: RecurringSchedule) => void;
  schedule: RecurringSchedule;
}) {
  const [draft, setDraft] = useState(schedule);
  const update = (patch: Partial<RecurringSchedule>) =>
    setDraft((current) => ({ ...current, ...patch }));
  const fixed = (
    <Stack spacing={1.6} sx={{ pb: 1.4, px: 1.4 }}>
      {draft.frequency === "weekly" ? (
        <ChoiceGrid
          ariaLabel={translate("recurring.date")}
          columns={7}
          onChange={(weekday) => update({ weekday })}
          options={weekdayOptions}
          value={draft.weekday}
        />
      ) : null}
      {draft.frequency === "yearly" ? (
        <ChoiceGrid
          ariaLabel={translate("recurring.monthLabel", {
            month: String(draft.month ?? 1),
          })}
          columns={6}
          onChange={(month) => update({ month })}
          options={monthOptions}
          value={draft.month}
        />
      ) : null}
      {draft.frequency !== "weekly" ? (
        <ChoiceGrid
          ariaLabel={translate("recurring.fixedDay")}
          columns={7}
          onChange={(dayOfMonth) => update({ dayOfMonth })}
          options={dayOptions}
          value={draft.dayOfMonth}
        />
      ) : null}
      <Box>
        <Typography sx={shiftLabelSx}>
          {translate("recurring.holidayShiftLabel")}
        </Typography>
        <SegmentTabs
          ariaLabel={translate("recurring.holidayShiftLabel")}
          items={recurringHolidayShifts.map((value) => ({
            label: translate(`recurring.holidayShifts.${value}`),
            value,
          }))}
          onChange={(value) =>
            update({
              holidayShift: value as RecurringSchedule["holidayShift"],
            })
          }
          value={draft.holidayShift}
        />
      </Box>
    </Stack>
  );
  return (
    <Stack spacing={2} sx={{ pb: 2, pt: 0.5 }}>
      {draft.frequency === "monthly" ? (
        <OptionList>
          <OptionRow
            label={translate("recurring.fixedDay")}
            onSelect={() =>
              update({
                dayOfMonth: draft.dayOfMonth ?? 1,
                dayRule: "fixed",
              })
            }
            selected={draft.dayRule === "fixed"}
          >
            {draft.dayRule === "fixed" ? fixed : null}
          </OptionRow>
          <OptionRow
            label={translate("recurring.firstWorkday")}
            onSelect={() => update({ dayRule: "first_workday" })}
            selected={draft.dayRule === "first_workday"}
          />
          <OptionRow
            label={translate("recurring.lastWorkday")}
            onSelect={() => update({ dayRule: "last_workday" })}
            selected={draft.dayRule === "last_workday"}
          />
        </OptionList>
      ) : (
        <Box sx={{ pt: 1.4 }}>{fixed}</Box>
      )}
      <Button
        fullWidth
        onClick={() =>
          onConfirm(
            draft.dayRule === "fixed" ? draft : { ...draft, dayOfMonth: null },
          )
        }
        sx={pickerDrawerDoneButtonSx}
        variant="contained"
      >
        {translate("recurring.confirm")}
      </Button>
    </Stack>
  );
}

const shiftLabelSx = {
  color: "text.secondary",
  fontSize: 13,
  fontWeight: 700,
  mb: 0.8,
} as const;
