"use client";

import ArrowDropDownRoundedIcon from "@mui/icons-material/ArrowDropDownRounded";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Fragment, useState } from "react";

import { DataItemCard } from "atoms/ui/DataItemCard";
import { DataItemCardList } from "atoms/ui/DataItemCardList";
import { activityLogMessages as m } from "config/activityLogMessages";
import { routePaths } from "config/paths";
import {
  activityEntityTypes,
  type ActivityLogPage,
  type ActivityTargetType,
} from "internal/activityLog";
import { LoadMoreOnVisible } from "molecules/ui/LoadMoreOnVisible/LoadMoreOnVisible";
import { ActivityLogDetailDrawer } from "organisms/settings/ActivityLogDetailDrawer/ActivityLogDetailDrawer";
import { ActivityLogRow } from "organisms/settings/ActivityLogRow/ActivityLogRow";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  LoadActivityLogPageAction,
  UndoLedgerActivityAction,
} from "types/activityLog";
import {
  formatActivityTime,
  getActivityMember,
  getActivityTargetText,
  getActivityUndoView,
  getActivityVerb,
  groupActivitiesByDay,
} from "utils/activityLogDisplay";

import { useActivityLog } from "./useActivityLog";

const targetTypeFilters: (ActivityTargetType | null)[] = [
  null,
  "transaction_record",
  ...activityEntityTypes,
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
  const [filterAnchor, setFilterAnchor] = useState<HTMLElement | null>(null);
  const { actorUserId, targetType } = log.filters;
  const filterLabel = actorUserId
    ? (page.members[actorUserId]?.name ?? m.unknownMember)
    : m.allMembers;

  return (
    <SettingsPageLayout
      back={{ href: routePaths.settings, label: m.backToSettings }}
      title={m.title}
    >
      <Stack spacing={1.5}>
        <Stack
          direction="row"
          spacing={0.75}
          sx={{ overflowX: "auto", pb: 0.25, scrollbarWidth: "none" }}
        >
          {targetTypeFilters.map((type) => (
            <Chip
              color={type === targetType ? "primary" : "default"}
              key={type ?? "all"}
              label={type ? m.targetLabels[type] : m.allTypes}
              onClick={() => {
                if (type !== targetType)
                  log.changeFilters({ targetType: type });
              }}
              variant={type === targetType ? "filled" : "outlined"}
            />
          ))}
          {members.length > 1 ? (
            <>
              <Button
                aria-haspopup="menu"
                color={actorUserId ? "primary" : "inherit"}
                endIcon={<ArrowDropDownRoundedIcon />}
                onClick={(event) => setFilterAnchor(event.currentTarget)}
                size="small"
                sx={{ borderRadius: 999, flexShrink: 0, ml: "auto" }}
                variant="outlined"
              >
                {filterLabel}
              </Button>
              <Menu
                anchorEl={filterAnchor}
                onClose={() => setFilterAnchor(null)}
                open={filterAnchor !== null}
              >
                {[
                  { name: m.allMembers, userId: null as string | null },
                  ...members,
                ].map((member) => (
                  <MenuItem
                    key={member.userId ?? "all"}
                    onClick={() => {
                      setFilterAnchor(null);
                      if (member.userId !== actorUserId)
                        log.changeFilters({ actorUserId: member.userId });
                    }}
                    selected={member.userId === actorUserId}
                  >
                    {member.name}
                  </MenuItem>
                ))}
              </Menu>
            </>
          ) : null}
        </Stack>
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
                          actor={getActivityMember(
                            page.members,
                            activity.actorUserId,
                          )}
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
          log.selected
            ? getActivityMember(page.members, log.selected.actorUserId)
            : null
        }
        canUndo={canUndo}
        names={page.names}
        now={now}
        onClose={log.closeDetail}
        onUndo={(activity) => void log.undo(activity)}
      />
    </SettingsPageLayout>
  );
}
