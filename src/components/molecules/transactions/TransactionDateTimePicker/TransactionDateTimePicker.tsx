"use client";

import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { useEffect, useMemo, useRef, useState } from "react";

import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import { BottomSheetDrawer } from "molecules/ui/BottomSheetDrawer/BottomSheetDrawer";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { keyframes } from "@mui/material/styles";

import { transactionDateTimePickerMessages as messages } from "@/constants/transactions";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { designTokens } from "theme/theme";
import { amountKeypadZIndex } from "theme/zIndex";

import { TransactionBottomEditorDrawer } from "molecules/transactions/TransactionBottomEditorDrawer/TransactionBottomEditorDrawer";

import { CalendarGrid } from "./CalendarGrid";
import { DateSettingRow, TimeSettingRow } from "./DateTimeSettingRows";
import { MonthPicker, type MonthPickerSelection } from "./MonthPicker";
import { TimePickerColumns } from "./TimePickerColumns";
import {
  buildCalendarDays,
  formatDateOnlyLabel,
  formatDateTimeLabel,
  formatDateValue,
  formatTimeDisplay,
  getMonthStart,
  pad,
  splitTimeValue,
  type MonthSlideDirection,
} from "./dateTimePickerUtils";

// 这个抽屉除了在独立页面里使用，还会在 TransactionFilterDialog 等 Dialog 内触发，
// 因此复用 amountKeypadZIndex（明确高于 dialog / dropdown 的层级），而不是只
// 够用来避开底部导航栏的 appZIndex.bottomSheet。
export const dateTimePickerDrawerSx = {
  zIndex: amountKeypadZIndex,
};

type TransactionDateTimePickerProps = {
  date: string;
  editor?: { open: boolean; onClose: () => void; title: string };
  fieldLabel?: string;
  onDateChange: (value: string) => void;
  onTimeChange?: (value: string) => void;
  openPickerLabel?: string;
  showTime?: boolean;
  time?: string;
};

const slideMonthFromLeft = keyframes`
  from {
    opacity: 0;
    transform: translateX(-24px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
`;

const slideMonthFromRight = keyframes`
  from {
    opacity: 0;
    transform: translateX(24px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
`;

export function TransactionDateTimePicker({
  date,
  editor,
  fieldLabel = messages.fieldLabel,
  onDateChange,
  onTimeChange,
  openPickerLabel = messages.openPicker,
  showTime = true,
  time = "00:00:00",
}: TransactionDateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [calendarExpanded, setCalendarExpanded] = useState(true);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => getMonthStart(date));
  const [monthSlide, setMonthSlide] = useState<{
    direction: MonthSlideDirection;
    key: number;
  }>({ direction: 0, key: 0 });
  const [pickerYear, setPickerYear] = useState(visibleMonth.getFullYear());
  const [pickerMonth, setPickerMonth] = useState(visibleMonth.getMonth());
  const selectedYearRef = useRef<HTMLButtonElement>(null);
  const selectedMonthRef = useRef<HTMLButtonElement>(null);
  const hourRef = useRef<HTMLButtonElement>(null);
  const minuteRef = useRef<HTMLButtonElement>(null);
  const secondRef = useRef<HTMLButtonElement>(null);
  const monthPickerOverlayRef = useRef<HTMLDivElement>(null);
  const calendarDays = useMemo(
    () => buildCalendarDays(visibleMonth),
    [visibleMonth],
  );
  const yearOptions = useMemo(
    () =>
      Array.from(
        { length: 101 },
        (_, index) => visibleMonth.getFullYear() - 50 + index,
      ),
    [visibleMonth],
  );
  const [today, setToday] = useState("");
  const timeParts = splitTimeValue(time);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 客户端挂载后读取本地日期，避免服务端水合差异。
    setToday(formatDateValue(new Date()));
  }, []);

  useEffect(() => {
    if (!monthPickerOpen) return;

    selectedYearRef.current?.scrollIntoView?.({ block: "center" });
    selectedMonthRef.current?.scrollIntoView?.({ block: "center" });
  }, [monthPickerOpen]);

  // 年月 picker 关闭时，避免键盘焦点进入隐藏的 overlay。
  useEffect(() => {
    const el = monthPickerOverlayRef.current;
    if (!el) return;
    if (monthPickerOpen) {
      el.removeAttribute("inert");
    } else {
      el.setAttribute("inert", "");
    }
  }, [monthPickerOpen]);

  function changeMonth(offset: number) {
    setMonthSlide((current) => ({
      direction: offset < 0 ? -1 : 1,
      key: current.key + 1,
    }));
    setVisibleMonth(
      (currentMonth) =>
        new Date(
          currentMonth.getFullYear(),
          currentMonth.getMonth() + offset,
          1,
        ),
    );
  }

  function openMonthPicker() {
    setPickerYear(visibleMonth.getFullYear());
    setPickerMonth(visibleMonth.getMonth());
    setMonthPickerOpen((current) => !current);
  }

  function confirmMonthPicker({ year, month }: MonthPickerSelection) {
    setMonthSlide((current) => ({ direction: 0, key: current.key + 1 }));
    setVisibleMonth(new Date(year, month, 1));
    setMonthPickerOpen(false);
  }

  useBackLayer(open && !editor, closeDrawer);
  useBackLayer(monthPickerOpen, () => setMonthPickerOpen(false), 1);

  function closeDrawer() {
    setMonthPickerOpen(false);
    setTimePickerOpen(false);
    setOpen(false);
  }

  function handleDateRowClick() {
    if (!showTime) return;

    setMonthPickerOpen(false);

    const nextExpanded = !calendarExpanded;
    setCalendarExpanded(nextExpanded);

    if (nextExpanded) {
      setTimePickerOpen(false);
    }
  }

  function handleTimeRowClick() {
    setMonthPickerOpen(false);

    const nextOpen = !timePickerOpen;
    setTimePickerOpen(nextOpen);

    if (nextOpen) {
      setCalendarExpanded(false);
    }
  }

  function handleTimePartChange(hour: number, minute: number, second: number) {
    onTimeChange?.(`${pad(hour)}:${pad(minute)}:${pad(second)}`);
  }

  function handleTimeCollapseEntered() {
    hourRef.current?.scrollIntoView?.({ block: "center" });
    minuteRef.current?.scrollIntoView?.({ block: "center" });
    secondRef.current?.scrollIntoView?.({ block: "center" });
  }

  const editorContent = (
    <Box sx={{ overflow: "hidden", position: "relative" }}>
      <Stack>
        {/* 日期 行 */}
        <DateSettingRow
          date={date}
          expanded={calendarExpanded}
          monthPickerOpen={monthPickerOpen}
          onDateClick={handleDateRowClick}
          onMonthNext={() => changeMonth(1)}
          onMonthPickerClick={openMonthPicker}
          onMonthPrev={() => changeMonth(-1)}
          visibleMonth={visibleMonth}
        />

        <Box
          ref={monthPickerOverlayRef}
          aria-hidden={!monthPickerOpen}
          data-month-picker-overlay
          sx={{
            bgcolor: "background.paper",
            bottom: 0,
            boxShadow: "var(--user-theme-card-shadow)",
            clipPath: monthPickerOpen ? "inset(0 0 0 0)" : "inset(0 0 100% 0)",
            display: "flex",
            flexDirection: "column",
            left: 0,
            opacity: monthPickerOpen ? 1 : 0,
            overflow: "hidden",
            pointerEvents: monthPickerOpen ? "auto" : "none",
            position: "absolute",
            right: 0,
            top: 56,
            transform: monthPickerOpen ? "translateY(0)" : "translateY(-12px)",
            transformOrigin: "top center",
            transition:
              "clip-path 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out, transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
            zIndex: 4,
            "@media (prefers-reduced-motion: reduce)": {
              clipPath: "inset(0 0 0 0)",
              transform: "none",
              transition: "none",
            },
          }}
        >
          <MonthPicker
            month={pickerMonth}
            monthRef={selectedMonthRef}
            onMonthChange={setPickerMonth}
            onSubmit={confirmMonthPicker}
            onYearChange={setPickerYear}
            year={pickerYear}
            yearOptions={yearOptions}
            yearRef={selectedYearRef}
          />
        </Box>

        {/* 日历展开区 */}
        <Collapse in={calendarExpanded} timeout={designTokens.motion.collapse}>
          <Box
            sx={{
              height: 230,
              overflow: "hidden",
              px: 2,
              py: 1,
            }}
          >
            <Box
              key={monthSlide.key}
              sx={{
                animation:
                  monthSlide.direction === 0
                    ? "none"
                    : `${monthSlide.direction < 0 ? slideMonthFromLeft : slideMonthFromRight} 220ms cubic-bezier(0.22, 1, 0.36, 1)`,
                height: "100%",
                "@media (prefers-reduced-motion: reduce)": {
                  animation: "none",
                },
              }}
            >
              <CalendarGrid
                calendarDays={calendarDays}
                date={date}
                onDateChange={onDateChange}
                today={today}
              />
            </Box>
          </Box>
        </Collapse>

        {/* 时刻 行 */}
        {showTime ? (
          <>
            <TimeSettingRow
              expanded={timePickerOpen}
              onTimeClick={handleTimeRowClick}
              time={formatTimeDisplay(time)}
            />

            {/* 时间列展开区 */}
            <Collapse
              in={timePickerOpen}
              timeout={designTokens.motion.collapse}
              onEntered={handleTimeCollapseEntered}
            >
              <TimePickerColumns
                hourRef={hourRef}
                minuteRef={minuteRef}
                onTimePartChange={handleTimePartChange}
                secondRef={secondRef}
                timeParts={timeParts}
              />
            </Collapse>
          </>
        ) : null}
      </Stack>
    </Box>
  );
  if (editor)
    return (
      <TransactionBottomEditorDrawer
        open={editor.open}
        title={editor.title}
        onClose={editor.onClose}
      >
        {editorContent}
      </TransactionBottomEditorDrawer>
    );

  return (
    <>
      <Box>
        <Typography
          color="textPrimary"
          sx={{ fontSize: "0.8125rem", fontWeight: 800, mb: 0.75, px: 0.25 }}
          variant="body2"
        >
          {fieldLabel}
        </Typography>
        <Button
          aria-label={openPickerLabel}
          fullWidth
          onClick={() => {
            setVisibleMonth(getMonthStart(date));
            setMonthPickerOpen(false);
            setCalendarExpanded(true);
            setTimePickerOpen(false);
            setOpen(true);
          }}
          startIcon={<AccessTimeOutlinedIcon />}
          type="button"
          variant="outlined"
          sx={{
            bgcolor: "var(--user-theme-card-bg)",
            borderColor: "var(--user-theme-card-border)",
            borderRadius: `${designTokens.radius.md}px`,
            color: "text.primary",
            justifyContent: "flex-start",
            minHeight: 50,
            px: 1.5,
          }}
        >
          {showTime
            ? formatDateTimeLabel(date, time, today)
            : formatDateOnlyLabel(date, today)}
        </Button>
      </Box>

      <BottomSheetDrawer
        onClose={closeDrawer}
        open={open}
        sx={dateTimePickerDrawerSx}
        slotProps={{
          paper: {
            sx: {
              borderRadius: "16px 16px 0 0",
              maxHeight: "90dvh",
              overflow: "hidden",
            },
          },
        }}
      >
        <Stack sx={{ pb: bottomNavigationLayout.safeAreaPaddingBottom }}>
          <Stack
            data-bottom-sheet-drag-header
            direction="row"
            sx={{
              alignItems: "center",
              justifyContent: "flex-end",
              px: 2,
              py: 0.75,
            }}
          >
            <Button
              onClick={closeDrawer}
              type="button"
              variant="text"
              sx={{ color: "var(--user-theme-action-text)" }}
            >
              {messages.close}
            </Button>
          </Stack>

          {editorContent}
        </Stack>
      </BottomSheetDrawer>
    </>
  );
}
