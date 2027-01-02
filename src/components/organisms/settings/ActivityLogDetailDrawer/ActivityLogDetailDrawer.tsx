"use client";

import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { Fragment } from "react";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { DataItemCard } from "atoms/ui/DataItemCard";
import { MemberAvatar } from "atoms/ui/MemberAvatar/MemberAvatar";
import { translate } from "i18n/translate";
import { routePaths, transactionEditHref } from "config/paths";
import {
  isRecordTarget,
  type ActivityLogNames,
  type LedgerActivity,
} from "internal/activityLog";
import { PickerDrawerHeader } from "molecules/transactions/PickerDrawerHeader/PickerDrawerHeader";
import { BottomSheetDrawer } from "molecules/ui/BottomSheetDrawer/BottomSheetDrawer";
import { ActivityActorName } from "organisms/settings/ActivityActorName/ActivityActorName";
import {
  type ActivityActor,
  buildTargetDiffRows,
  formatActivityDateTime,
  getActivityBlockedReason,
  getActivityTargetHeading,
  getActivityUndoView,
  getActivityVerb,
  getSingleTargetText,
} from "utils/activityLogDisplay";

export type ActivityLogDetailDrawerProps = {
  activity: LedgerActivity | null;
  actor: ActivityActor | null;
  canUndo: boolean;
  names: ActivityLogNames;
  now?: Date;
  onClose: () => void;
  /** 点「查看记录」离开前调用（记下列表的浏览状态，返回时恢复）。 */
  onOpenRecord?: () => void;
  onUndo: (activity: LedgerActivity) => void;
};

/** 点开一条操作：改前 → 改后、不能撤回的原因、撤回按钮。 */
export function ActivityLogDetailDrawer({
  activity,
  actor,
  canUndo,
  names,
  now,
  onClose,
  onOpenRecord,
  onUndo,
}: ActivityLogDetailDrawerProps) {
  return (
    <BottomSheetDrawer onClose={onClose} open={activity !== null}>
      {activity ? (
        <ActivityLogDetail
          activity={activity}
          actor={actor}
          canUndo={canUndo}
          names={names}
          now={now}
          onClose={onClose}
          onOpenRecord={onOpenRecord}
          onUndo={onUndo}
        />
      ) : null}
    </BottomSheetDrawer>
  );
}

function ActivityLogDetail({
  activity,
  actor,
  canUndo,
  names,
  now,
  onClose,
  onOpenRecord,
  onUndo,
}: ActivityLogDetailDrawerProps & { activity: LedgerActivity }) {
  const verb = getActivityVerb(activity);
  const undoView = getActivityUndoView(activity);
  const single = activity.targetCount === 1 ? activity.targets[0] : null;
  const diffRows = single ? buildTargetDiffRows(single, names) : [];
  const blockedReason =
    undoView.kind === "blocked"
      ? getActivityBlockedReason(undoView.target)
      : null;
  const actorName = actor?.name ?? translate("activityLog.unknownMember");
  const showUndo = canUndo && undoView.kind === "available";
  // 删除操作、已撤回的新增，记录已不在，不给链接。
  const viewHref =
    single &&
    isRecordTarget(single) &&
    !activity.undoneAt &&
    !activity.undoOf &&
    single.change !== "delete"
      ? transactionEditHref(single.targetId, routePaths.settingsActivity)
      : null;

  return (
    <>
      <PickerDrawerHeader
        closeLabel={translate("activityLog.close")}
        onClose={onClose}
        title={verb}
      />
      <Stack spacing={2} sx={{ pb: 3, pt: 1, px: 2 }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
          <MemberAvatar
            avatarUrl={actor?.avatarUrl}
            color={actor?.color ?? null}
            name={actorName}
            seed={actor?.userId ?? activity.actorUserId ?? actorName}
            size={32}
          />
          <Typography>
            <ActivityActorName actor={actor} />
            <Box component="span" sx={{ color: "text.secondary", ml: 1 }}>
              {formatActivityDateTime(activity.createdAt, now)}
            </Box>
          </Typography>
        </Stack>
        <DataItemCard>
          {single ? (
            <>
              <Typography
                sx={{ fontWeight: 700, pb: diffRows.length ? 0.5 : 0 }}
              >
                {diffRows.length
                  ? getActivityTargetHeading(single, names)
                  : getSingleTargetText(single, names)}
              </Typography>
              {diffRows.length ? <Divider /> : null}
              {diffRows.length ? (
                <Box sx={diffGridSx}>
                  {diffRows.map((row) => (
                    <Fragment key={row.label}>
                      <Typography sx={diffLabelSx} variant="body2">
                        {row.label}
                      </Typography>
                      <Typography sx={diffBeforeSx}>{row.before}</Typography>
                      <ArrowForwardRoundedIcon sx={diffArrowSx} />
                      <Typography sx={{ fontWeight: 700, minWidth: 0 }}>
                        {row.after}
                      </Typography>
                    </Fragment>
                  ))}
                </Box>
              ) : null}
            </>
          ) : (
            <Stack divider={<Divider />}>
              {activity.targets.map((target) => (
                <Typography key={target.targetId} noWrap sx={{ py: 0.75 }}>
                  {getSingleTargetText(target, names)}
                </Typography>
              ))}
            </Stack>
          )}
        </DataItemCard>
        {blockedReason && canUndo ? (
          <Typography color="error" variant="body2">
            {blockedReason}
          </Typography>
        ) : null}
        {viewHref || showUndo ? (
          <Stack direction="row" spacing={1}>
            {viewHref ? (
              <Button
                component={Link}
                fullWidth
                href={viewHref}
                onClick={onOpenRecord}
                variant="outlined"
              >
                {translate("activityLog.viewRecord")}
              </Button>
            ) : null}
            {showUndo ? (
              <ActionButton
                fullWidth
                onClick={() => onUndo(activity)}
                variant="contained"
              >
                {translate("activityLog.undo")}
              </ActionButton>
            ) : null}
          </Stack>
        ) : null}
      </Stack>
    </>
  );
}

/** 改前改后按列对齐：项目名按最长的一项占一行宽度，不折行。 */
const diffGridSx = {
  alignItems: "center",
  columnGap: 1,
  display: "grid",
  gridTemplateColumns: "max-content minmax(0, auto) auto minmax(0, 1fr)",
  rowGap: 2,
  py: 1,
} as const;
const diffLabelSx = {
  color: "text.secondary",
  whiteSpace: "nowrap",
} as const;
const diffBeforeSx = {
  color: "text.secondary",
  minWidth: 0,
  textDecoration: "line-through",
} as const;
const diffArrowSx = {
  color: "text.secondary",
  fontSize: 18,
} as const;
