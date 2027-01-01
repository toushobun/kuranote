import type { RefObject } from "react";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";

import { translate } from "i18n/translate";
import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import { primaryActionButtonNoHoverBrightenSx } from "atoms/ui/PrimaryActionButton/primaryActionButtonSx";
import { designTokens } from "theme/theme";

import {
  PickerColumn,
  getCenteredPickerValue,
  pickerOptionSx,
  scrollPickerOptionIntoView,
} from "./PickerColumn";

export type MonthPickerSelection = { year: number; month: number };

export function MonthPicker({
  allMonthsOption,
  monthCount = 12,
  selectionScrollBehavior = "smooth",
  submitLabel = translate("transactionDateTimePicker.confirm"),
  month,
  monthRef,
  onMonthChange,
  onSubmit,
  onYearChange,
  year,
  yearOptions,
  yearRef,
}: {
  allMonthsOption?: {
    label: string;
    selected: boolean;
    onSelect: () => void;
    ref: RefObject<HTMLButtonElement | null>;
  };
  monthCount?: number;
  selectionScrollBehavior?: "smooth" | "instant";
  submitLabel?: string;
  month: number;
  monthRef: RefObject<HTMLButtonElement | null>;
  onMonthChange: (value: number) => void;
  onSubmit: (selection: MonthPickerSelection) => void;
  onYearChange: (value: number) => void;
  year: number;
  yearOptions: number[];
  yearRef: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <Stack sx={{ flex: 1, minHeight: 0 }}>
      <Stack
        direction="row"
        sx={{
          flex: 1,
          minHeight: 0,
          alignSelf: "center",
          position: "relative",
          maxWidth: 320,
          px: 2,
          width: "100%",
        }}
      >
        <Box
          sx={{
            bgcolor: "action.hover",
            height: 40,
            left: 16,
            pointerEvents: "none",
            position: "absolute",
            right: 16,
            top: "50%",
            transform: "translateY(-50%)",
          }}
        />
        <PickerColumn
          onChange={(value) => {
            if (value === -1) allMonthsOption?.onSelect();
            else onYearChange(value);
          }}
          overlay={false}
        >
          {allMonthsOption ? (
            <Button
              aria-label={allMonthsOption.label}
              aria-pressed={allMonthsOption.selected}
              data-picker-value={-1}
              onClick={(event) => {
                scrollPickerOptionIntoView(
                  event.currentTarget,
                  selectionScrollBehavior,
                );
                allMonthsOption.onSelect();
              }}
              disableRipple
              ref={allMonthsOption.selected ? allMonthsOption.ref : undefined}
              type="button"
              sx={pickerOptionSx(allMonthsOption.selected)}
            >
              {allMonthsOption.label}
            </Button>
          ) : null}
          {yearOptions.map((option) => (
            <Button
              key={option}
              aria-label={translate(
                "transactionDateTimePicker.yearOptionAria",
                {
                  year: String(option),
                },
              )}
              data-picker-value={option}
              onClick={(event) => {
                scrollPickerOptionIntoView(
                  event.currentTarget,
                  selectionScrollBehavior,
                );
                onYearChange(option);
              }}
              disableRipple
              ref={
                option === year && !allMonthsOption?.selected
                  ? yearRef
                  : undefined
              }
              type="button"
              sx={pickerOptionSx(option === year && !allMonthsOption?.selected)}
            >
              {translate("transactionDateTimePicker.yearOption", {
                year: String(option),
              })}
            </Button>
          ))}
        </PickerColumn>
        <PickerColumn onChange={onMonthChange} overlay={false}>
          {Array.from(
            { length: allMonthsOption?.selected ? 0 : monthCount },
            (_, option) => (
              <Button
                key={option}
                aria-label={translate(
                  "transactionDateTimePicker.monthOptionAria",
                  { month: String(option + 1) },
                )}
                data-picker-value={option}
                onClick={(event) => {
                  scrollPickerOptionIntoView(
                    event.currentTarget,
                    selectionScrollBehavior,
                  );
                  onMonthChange(option);
                }}
                disableRipple
                ref={option === month ? monthRef : undefined}
                type="button"
                sx={pickerOptionSx(option === month)}
              >
                {translate("transactionDateTimePicker.monthOption", {
                  month: String(option + 1),
                })}
              </Button>
            ),
          )}
        </PickerColumn>
      </Stack>
      <Box sx={{ flexShrink: 0, px: 3, py: 1 }}>
        <PrimaryActionButton
          aria-label={translate("transactionDateTimePicker.selectMonth")}
          fullWidth
          onClick={() => {
            const selectedYearRef = allMonthsOption?.selected
              ? allMonthsOption.ref
              : yearRef;
            const visibleYear = getCenteredPickerValue(
              selectedYearRef.current?.parentElement ?? null,
            );
            const visibleMonth = getCenteredPickerValue(
              monthRef.current?.parentElement ?? null,
            );
            onSubmit({
              year: visibleYear ?? (allMonthsOption?.selected ? -1 : year),
              month: visibleMonth ?? month,
            });
          }}
          type="button"
          sx={{
            borderRadius: `${designTokens.radius.md}px`,
            fontWeight: 700,
            minHeight: 40,
            ...primaryActionButtonNoHoverBrightenSx,
          }}
        >
          {submitLabel}
        </PrimaryActionButton>
      </Box>
    </Stack>
  );
}
