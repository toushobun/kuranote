"use client";

import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import type { Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { Fragment } from "react";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { InlineLoading } from "atoms/ui/InlineLoading/InlineLoading";
import { activityLogMessages as m } from "config/activityLogMessages";
import { translate } from "i18n/translate";
import type {
  ActivityLogNames,
  ActivityMember,
  LedgerActivity,
} from "internal/activityLog";
import { groupHeaderAttribute } from "lib/react/useStuckGroupHeaders";
import { LoadMoreOnVisible } from "molecules/ui/LoadMoreOnVisible/LoadMoreOnVisible";
import { ActivityLogRow } from "organisms/settings/ActivityLogRow/ActivityLogRow";
import { settingsStickyHeaderBottomVar } from "templates/layout/SettingsStickyHeader";
import { rowPressSx } from "theme/actionHoverSx";
import { designTokens } from "theme/theme";
import {
  formatActivityTime,
  getActivityActor,
  getActivityTargetText,
  getActivityUndoView,
  getActivityVerb,
  type ActivityDayGroup,
  type ActivitySection,
} from "utils/activityLogDisplay";

import type { ActivityDayState } from "./useActivityLog";

const sectionHeaderHeight = 56;
const dayHeaderHeight = 44;
const sectionHeaderTop = `var(${settingsStickyHeaderBottomVar}, 0px)`;
// 卡片内侧的圆角（卡片圆角减去 1px 边框），标题的底色贴着卡片圆角。
const innerRadius = `${designTokens.radius.md - 1}px`;

type ActivityLogSectionCardProps = {
  canUndo: boolean;
  dayStates: Record<string, ActivityDayState>;
  expanded: boolean;
  expandedDays: ReadonlySet<string>;
  members: Record<string, ActivityMember>;
  names: ActivityLogNames;
  onLoadMore: (day: string) => void;
  onOpen: (activityId: string) => void;
  onRetry: (day: string) => void;
  onToggle: () => void;
  onToggleDay: (day: string) => void;
  onUndo: (activity: LedgerActivity) => void;
  section: ActivitySection;
};

/** 一组（7 天内 / 某个月）：标题行带条数，展开后一天一行，点开那天才读记录。 */
export function ActivityLogSectionCard({
  expanded,
  onToggle,
  section,
  ...dayProps
}: ActivityLogSectionCardProps) {
  return (
    <DataItemCard disablePadding>
      <GroupHeader
        count={section.count}
        expanded={expanded}
        label={section.label}
        onToggle={onToggle}
        variant="section"
      />
      <Collapse
        in={expanded}
        timeout={designTokens.motion.collapse}
        unmountOnExit
      >
        {section.days.map((day, index) => (
          <DayGroup
            day={day}
            key={day.day}
            last={index === section.days.length - 1}
            {...dayProps}
          />
        ))}
      </Collapse>
    </DataItemCard>
  );
}

function DayGroup({
  canUndo,
  day,
  dayStates,
  expandedDays,
  last,
  members,
  names,
  onLoadMore,
  onOpen,
  onRetry,
  onToggleDay,
  onUndo,
}: Omit<ActivityLogSectionCardProps, "expanded" | "onToggle" | "section"> & {
  day: ActivityDayGroup;
  last: boolean;
}) {
  const expanded = expandedDays.has(day.day);
  const state = dayStates[day.day];
  return (
    <Box>
      <Divider />
      <GroupHeader
        count={day.count}
        expanded={expanded}
        label={day.label}
        onToggle={() => onToggleDay(day.day)}
        roundBottom={last && !expanded}
        variant="day"
      />
      <Collapse
        in={expanded}
        timeout={designTokens.motion.collapse}
        unmountOnExit
      >
        {state?.activities.map((activity) => {
          const view = getActivityUndoView(activity);
          return (
            <Fragment key={activity.id}>
              <Divider />
              <ActivityLogRow
                actor={getActivityActor(members, activity)}
                actorUserId={activity.actorUserId}
                canUndo={canUndo && view.kind === "available"}
                onOpen={() => onOpen(activity.id)}
                onUndo={() => onUndo(activity)}
                targetText={getActivityTargetText(activity, names)}
                time={formatActivityTime(activity.createdAt)}
                undone={view.kind === "undone"}
                verb={getActivityVerb(activity)}
              />
            </Fragment>
          );
        })}
        {state?.loading && state.activities.length === 0 ? (
          <InlineLoading />
        ) : null}
        {state?.error ? (
          <Stack sx={{ alignItems: "center", py: 1 }}>
            <Typography color="error" variant="body2">
              {state.error}
            </Typography>
            <Button onClick={() => onRetry(day.day)} size="small">
              {m.retry}
            </Button>
          </Stack>
        ) : null}
        <LoadMoreOnVisible
          enabled={Boolean(state?.nextCursor) && !state?.error}
          isLoading={Boolean(state?.loading)}
          onVisible={() => onLoadMore(day.day)}
        />
      </Collapse>
    </Box>
  );
}

/**
 * 分组标题：名称、条数、箭头，点整行展开 / 收起。展开后往下滑时停在页面顶部
 * （日期行停在组标题下面），随时可以点它收起。
 */
function GroupHeader({
  count,
  expanded,
  label,
  onToggle,
  roundBottom = false,
  variant,
}: {
  count: number;
  expanded: boolean;
  label: string;
  onToggle: () => void;
  /** 卡片里最后一行且收起：底色跟着卡片下面两角。 */
  roundBottom?: boolean;
  variant: "day" | "section";
}) {
  const section = variant === "section";
  return (
    <Box
      {...{ [groupHeaderAttribute]: "" }}
      sx={[
        section ? sectionHeaderSx(expanded) : dayHeaderSx,
        roundBottom && {
          borderBottomLeftRadius: innerRadius,
          borderBottomRightRadius: innerRadius,
        },
      ]}
    >
      <ButtonBase
        aria-expanded={expanded}
        aria-label={translate("expandableGroup.toggleLabel", {
          name: label,
          expanded: String(expanded),
        })}
        disableRipple
        onClick={onToggle}
        sx={[
          {
            alignItems: "center",
            borderRadius: "inherit",
            color: section ? "text.primary" : "text.secondary",
            display: "flex",
            gap: 1,
            height: "100%",
            justifyContent: "flex-start",
            pl: section ? dataItemCardPadding : 3,
            pr: dataItemCardPadding,
            textAlign: "left",
            width: "100%",
          },
          rowPressSx,
        ]}
        type="button"
      >
        <Typography
          component="span"
          noWrap
          sx={{
            flex: 1,
            fontSize: section ? 16 : 14,
            fontWeight: 700,
            minWidth: 0,
          }}
        >
          {label}
        </Typography>
        <Typography
          sx={{ color: "text.secondary", fontSize: 13, fontWeight: 700 }}
        >
          {m.groupCount(count)}
        </Typography>
        <KeyboardArrowDownRoundedIcon
          aria-hidden="true"
          sx={{
            color: "text.secondary",
            fontSize: section ? 20 : 18,
            transform: expanded ? "rotate(180deg)" : "none",
            transition: `transform ${designTokens.motion.collapse}ms ease`,
            "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          }}
        />
      </ButtonBase>
    </Box>
  );
}

// 收起时四角跟着卡片圆角；展开后只留上面两角；吸顶时（data-stuck）不留圆角。
function sectionHeaderSx(expanded: boolean) {
  return {
    backgroundColor: "var(--user-theme-card-bg)",
    borderRadius: expanded ? `${innerRadius} ${innerRadius} 0 0` : innerRadius,
    height: sectionHeaderHeight,
    position: "sticky",
    top: sectionHeaderTop,
    zIndex: 2,
    "&[data-stuck]": { borderRadius: 0 },
  } as const;
}

// 浅灰底叠在卡片底色上（不透明），吸顶时下面的行不会透出来。
const dayHeaderSx = (theme: Theme) =>
  ({
    backgroundColor: "var(--user-theme-card-bg)",
    backgroundImage: `linear-gradient(${theme.palette.action.hover}, ${theme.palette.action.hover})`,
    height: dayHeaderHeight,
    position: "sticky",
    top: `calc(${sectionHeaderTop} + ${sectionHeaderHeight}px)`,
    zIndex: 1,
  }) as const;
