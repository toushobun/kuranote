"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { translate } from "i18n/translate";
import { recurringMonthEndDay } from "internal/recurring";
import { designTokens } from "theme/theme";
import { userThemeCardBorderSx } from "theme/userThemeCardSx";
import { weekdayLabel } from "utils/weekday";

/** 抽屉里的一组选项（单选，选中项右侧打勾）。 */
export function OptionList({ children }: { children: ReactNode }) {
  return (
    <Box role="list" sx={optionCardSx}>
      {children}
    </Box>
  );
}

export function OptionRow({
  children,
  label,
  onSelect,
  selected,
}: {
  children?: ReactNode;
  label: string;
  onSelect: () => void;
  selected: boolean;
}) {
  return (
    <Box role="listitem">
      <ButtonBase aria-pressed={selected} onClick={onSelect} sx={optionRowSx}>
        <Typography
          sx={{
            color: selected ? "primary.main" : "text.primary",
            flex: 1,
            fontSize: 15,
            fontWeight: selected ? 800 : 600,
          }}
        >
          {label}
        </Typography>
        {selected ? <CheckRoundedIcon sx={{ color: "primary.main" }} /> : null}
      </ButtonBase>
      {children}
    </Box>
  );
}

type GridOption = { label: string; value: number; wide?: boolean };

/** 日子、星期、月份共用的格子。 */
export function ChoiceGrid({
  ariaLabel,
  columns,
  disabled,
  onChange,
  options,
  value,
}: {
  ariaLabel: string;
  columns: number;
  disabled?: (value: number) => boolean;
  onChange: (value: number) => void;
  options: GridOption[];
  value: number | null;
}) {
  return (
    <Box
      aria-label={ariaLabel}
      role="group"
      sx={{
        display: "grid",
        gap: 0.6,
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <ButtonBase
            aria-pressed={selected}
            disabled={disabled?.(option.value)}
            key={option.value}
            onClick={() => onChange(option.value)}
            sx={{
              ...(option.wide ? { gridColumn: "span 2" } : null),
              bgcolor: selected
                ? "primary.main"
                : "var(--user-theme-segment-bg)",
              borderRadius: `${designTokens.radius.item}px`,
              color: selected ? "primary.contrastText" : "text.primary",
              fontSize: 14,
              fontWeight: 800,
              height: 36,
              "&.Mui-disabled": { opacity: 0.35 },
            }}
          >
            {option.label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export const dayOptions: GridOption[] = [
  ...Array.from({ length: 30 }, (_, index) => ({
    label: String(index + 1),
    value: index + 1,
  })),
  {
    get label() {
      return translate("recurring.monthEnd");
    },
    value: recurringMonthEndDay,
    wide: true,
  },
];

export const weekdayOptions: GridOption[] = [1, 2, 3, 4, 5, 6, 0].map(
  (value) => ({
    get label() {
      return weekdayLabel(value);
    },
    value,
  }),
);

export const monthOptions: GridOption[] = Array.from(
  { length: 12 },
  (_, index) => ({
    get label() {
      return translate("recurring.monthLabel", { month: String(index + 1) });
    },
    value: index + 1,
  }),
);

/** 开始 / 结束月份：上方切换年份，下方选月。 */
export function MonthPicker({
  isDisabled,
  onSelect,
  selected,
}: {
  isDisabled: (year: number, month: number) => boolean;
  onSelect: (year: number, month: number) => void;
  selected: { month: number; year: number } | null;
}) {
  const [year, setYear] = useState(
    () => selected?.year ?? new Date().getFullYear(),
  );
  return (
    <Stack spacing={1.2}>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between" }}
      >
        <IconButton
          aria-label={translate("recurring.previousYear")}
          onClick={() => setYear(year - 1)}
          size="small"
        >
          <ChevronLeftRoundedIcon />
        </IconButton>
        <Typography sx={{ fontSize: 15, fontWeight: 800 }}>
          {translate("recurring.yearLabel", { year: String(year) })}
        </Typography>
        <IconButton
          aria-label={translate("recurring.nextYear")}
          onClick={() => setYear(year + 1)}
          size="small"
        >
          <ChevronRightRoundedIcon />
        </IconButton>
      </Stack>
      <ChoiceGrid
        ariaLabel={translate("recurring.yearLabel", { year: String(year) })}
        columns={4}
        disabled={(month) => isDisabled(year, month)}
        onChange={(month) => onSelect(year, month)}
        options={monthOptions}
        value={selected?.year === year ? selected.month : null}
      />
    </Stack>
  );
}

const optionCardSx = {
  ...userThemeCardBorderSx,
  borderRadius: `${designTokens.radius.md}px`,
  overflow: "hidden",
  "& > * + *": { borderTop: "1px solid", borderColor: "divider" },
};

const optionRowSx = {
  alignItems: "center",
  display: "flex",
  minHeight: 52,
  px: 1.6,
  textAlign: "left",
  width: "100%",
};
