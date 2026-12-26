"use client";

import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Fragment } from "react";

import { DataItemCard } from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { activityLogMessages as m } from "config/activityLogMessages";
import { routePaths } from "config/paths";
import {
  activityFilterTypes,
  type ActivityFilterType,
  type ActivityLogPage,
} from "internal/activityLog";
import { LoadMoreOnVisible } from "molecules/ui/LoadMoreOnVisible/LoadMoreOnVisible";
import { SuccessFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { ActivityMemberFilter } from "organisms/settings/ActivityMemberFilter/ActivityMemberFilter";
import { ActivityLogDetailDrawer } from "organisms/settings/ActivityLogDetailDrawer/ActivityLogDetailDrawer";
import { ActivityLogRow } from "organisms/settings/ActivityLogRow/ActivityLogRow";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  LoadActivityLogPageAction,
  UndoLedgerActivityAction,
} from "types/activityLog";
import {
  formatActivityTime,
  getActivityActor,
  getActivityTargetText,
  getActivityUndoView,
  getActivityVerb,
  groupActivitiesByDay,
} from "utils/activityLogDisplay";

import { useActivityLog } from "./useActivityLog";

const targetTypeFilters: (ActivityFilterType | null)[] = [
  null,
  ...activityFilterTypes,
];

export type ActivityLogTemplateProps = {
  /** 当前用户能否写记录（只读成员看不到撤回）。 */
  canUndo: boolean;
  initialPage: ActivityLogPage;
  loadPageAction: LoadActivityLogPageAction;
  /** 「今天 / 昨天」的基准时间；Story 与测试里固定。 */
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
          label={type ? m.targetLabels[type] : m.allTypes}
          onClick={() => {
            if (type !== value) onChange?.(type);
          }}
          variant={type === value ? "filled" : "outlined"}
        />
      ))}
    </Stack>
  );
}

/** 操作记录（#1324）：谁对哪笔记录做了什么，7 天内可以撤回。 */
export function ActivityLogTemplate({
  canUndo,
  initialPage,
  loadPageAction,
  now,
  undoAction,
}: ActivityLogTemplateProps) {
  const log = useActivityLog({ initialPage, loadPageAction, undoAction });
  const { page } = log;
  const groups = groupActivitiesByDay(page.activities, now);
  const members = Object.values(page.members);
  const { actorUserId, targetType } = log.filters;

  const filterRow = (
    <ActivityTargetTypeFilterRow
      onChange={(type) => log.changeFilters({ targetType: type })}
      value={targetType}
    />
  );

  return (
    <SettingsPageLayout
      stickyHeader
      back={{ href: routePaths.settings, label: m.backToSettings }}
      action={
        members.length > 1 ? (
          <ActivityMemberFilter
            members={members}
            onChange={(userId) => log.changeFilters({ actorUserId: userId })}
            value={actorUserId}
          />
        ) : undefined
      }
      title={m.title}
      toolbar={filterRow}
    >
      <Stack spacing={1.5}>
        {page.activities.length === 0 && !log.loading ? (
          <Typography
            color="textSecondary"
            sx={{ py: 4, textAlign: "center" }}
            variant="body2"
          >
            {m.empty}
          </Typography>
        ) : (
          <DataItemCardList sx={{ opacity: log.loading ? 0.7 : 1 }}>
            {groups.map((group) => (
              <Stack key={group.key} spacing={0.75}>
                <Typography
                  component="h2"
                  sx={{ color: "text.secondary", fontWeight: 700, px: 1 }}
                  variant="body2"
                >
                  {group.label}
                </Typography>
                <DataItemCard disablePadding sx={{ overflow: "hidden" }}>
                  {group.activities.map((activity, index) => {
                    const view = getActivityUndoView(activity);
                    return (
                      <Fragment key={activity.id}>
                        {index > 0 ? <Divider /> : null}
                        <ActivityLogRow
                          actor={getActivityActor(page.members, activity)}
                          actorUserId={activity.actorUserId}
                          canUndo={canUndo && view.kind === "available"}
                          onOpen={() => log.openDetail(activity.id)}
                          onUndo={() => void log.undo(activity)}
                          targetText={getActivityTargetText(
                            activity,
                            page.names,
                          )}
                          time={formatActivityTime(activity.createdAt)}
                          undone={view.kind === "undone"}
                          verb={getActivityVerb(activity)}
                        />
                      </Fragment>
                    );
                  })}
                </DataItemCard>
              </Stack>
            ))}
          </DataItemCardList>
        )}
        {log.loadError ? (
          <Typography
            color="error"
            sx={{ textAlign: "center" }}
            variant="body2"
          >
            {log.loadError}
          </Typography>
        ) : null}
        <LoadMoreOnVisible
          enabled={page.nextCursor !== null && !log.loadError}
          isLoading={log.loading}
          onVisible={log.loadMore}
        />
      </Stack>
      <ActivityLogDetailDrawer
        activity={log.selected}
        actor={
          log.selected ? getActivityActor(page.members, log.selected) : null
        }
        canUndo={canUndo}
        names={page.names}
        now={now}
        onClose={log.closeDetail}
        onUndo={(activity) => void log.undo(activity)}
      />
      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        onClose={log.closeUndoSuccess}
        open={log.undoSucceeded}
        title={m.undoSuccess}
      />
    </SettingsPageLayout>
  );
}
