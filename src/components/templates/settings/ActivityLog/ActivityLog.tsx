"use client";

import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRef } from "react";

import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import {
  activityFilterTypes,
  type ActivityDayCount,
  type ActivityFilterType,
  type ActivityLogPage,
} from "internal/activityLog";
import { useStuckGroupHeaders } from "lib/react/useStuckGroupHeaders";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { ActivityMemberFilter } from "organisms/settings/ActivityMemberFilter/ActivityMemberFilter";
import { ActivityLogDetailDrawer } from "organisms/settings/ActivityLogDetailDrawer/ActivityLogDetailDrawer";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  LoadActivityLogDayCountsAction,
  LoadActivityLogPageAction,
  UndoLedgerActivityAction,
} from "types/activityLog";
import {
  getActivityActor,
  recentActivitySectionKey,
} from "utils/activityLogDisplay";

import { ActivityLogSectionCard } from "./ActivityLogSectionCard";
import { useActivityLog } from "./useActivityLog";

const targetTypeFilters: (ActivityFilterType | null)[] = [
  null,
  ...activityFilterTypes,
];

export type ActivityLogTemplateProps = {
  /** 当前用户能否写记录（只读成员看不到撤回）。 */
  canUndo: boolean;
  initialDayCounts: ActivityDayCount[];
  /** 默认展开那一天的第一页。 */
  initialDayPage: ActivityLogPage | null;
  loadDayCountsAction: LoadActivityLogDayCountsAction;
  loadPageAction: LoadActivityLogPageAction;
  /** 「今天 / 昨天」与 7 天内的基准时间；Story 与测试里固定。 */
  now?: Date;
  undoAction: UndoLedgerActivityAction;
};

/** 操作记录的对象类型筛选（全部 / 记录 / 商家…）；加载画面里显示「全部」选中的同一排。 */
export function ActivityTargetTypeFilterRow({
  onChange,
  value,
}: {
  onChange?: (type: ActivityFilterType | null) => void;
  value: ActivityFilterType | null;
}) {
  return (
    <Stack
      direction="row"
      spacing={0.75}
      sx={{ overflowX: "auto", pb: 0.25, scrollbarWidth: "none" }}
    >
      {targetTypeFilters.map((type) => (
        <Chip
          color={type === value ? "primary" : "default"}
          key={type ?? "all"}
          label={
            type
              ? translate(`activityLog.targetLabels.${type}`)
              : translate("activityLog.allTypes")
          }
          onClick={() => {
            if (type !== value) onChange?.(type);
          }}
          variant={type === value ? "filled" : "outlined"}
        />
      ))}
    </Stack>
  );
}

/** 操作记录（#1324）：7 天内的一组可以撤回，更早的按月分组；每组里一天一行，点开才读那天的记录（#1455）。 */
export function ActivityLogTemplate({
  canUndo,
  initialDayCounts,
  initialDayPage,
  loadDayCountsAction,
  loadPageAction,
  now,
  undoAction,
}: ActivityLogTemplateProps) {
  const log = useActivityLog({
    initialDayCounts,
    initialDayPage,
    loadDayCountsAction,
    loadPageAction,
    now,
    undoAction,
  });
  const listRef = useRef<HTMLDivElement>(null);
  useStuckGroupHeaders(
    listRef,
    [...log.expandedSections, ...log.expandedDays].join("|"),
  );
  const members = Object.values(log.members);
  const { actorUserId, targetType } = log.filters;
  const olderIndex = log.sections.findIndex(
    (section) => section.key !== recentActivitySectionKey,
  );

  return (
    <SettingsPageLayout
      stickyHeader
      back={{
        href: routePaths.settings,
        label: translate("activityLog.backToSettings"),
      }}
      action={
        members.length > 1 ? (
          <ActivityMemberFilter
            members={members}
            onChange={(userId) => log.changeFilters({ actorUserId: userId })}
            value={actorUserId}
          />
        ) : undefined
      }
      title={translate("activityLog.title")}
      toolbar={
        <ActivityTargetTypeFilterRow
          onChange={(type) => log.changeFilters({ targetType: type })}
          value={targetType}
        />
      }
    >
      <Stack
        ref={listRef}
        spacing={0.5}
        sx={{ opacity: log.countsLoading ? 0.7 : 1 }}
      >
        {log.sections.length === 0 && !log.countsLoading ? (
          <Typography
            color="textSecondary"
            sx={{ py: 4, textAlign: "center" }}
            variant="body2"
          >
            {translate("activityLog.empty")}
          </Typography>
        ) : null}
        {log.sections.map((section, index) => (
          <Stack key={section.key} spacing={0.75}>
            {index === olderIndex ? (
              <Typography
                component="h2"
                sx={{ color: "text.secondary", fontWeight: 700, pt: 1, px: 1 }}
                variant="body2"
              >
                {translate("activityLog.olderSection")}
              </Typography>
            ) : null}
            <ActivityLogSectionCard
              canUndo={canUndo}
              dayStates={log.dayStates}
              expanded={log.expandedSections.has(section.key)}
              expandedDays={log.expandedDays}
              members={log.members}
              names={log.names}
              onLoadMore={log.loadMore}
              onOpen={log.openDetail}
              onRetry={log.retryDay}
              onToggle={() => log.toggleSection(section.key)}
              onToggleDay={log.toggleDay}
              onUndo={(activity) => void log.undo(activity)}
              section={section}
            />
          </Stack>
        ))}
        {log.countsError ? (
          <Typography
            color="error"
            sx={{ textAlign: "center" }}
            variant="body2"
          >
            {log.countsError}
          </Typography>
        ) : null}
      </Stack>
      <ActivityLogDetailDrawer
        activity={log.selected}
        actor={
          log.selected ? getActivityActor(log.members, log.selected) : null
        }
        canUndo={canUndo}
        names={log.names}
        now={now}
        onClose={log.closeDetail}
        onOpenRecord={log.rememberView}
        onUndo={(activity) => void log.undo(activity)}
      />
      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        onClose={log.closeUndoSuccess}
        open={log.undoSucceeded}
        title={translate("activityLog.undoSuccess")}
      />
    </SettingsPageLayout>
  );
}
