"use client";

import UndoRoundedIcon from "@mui/icons-material/UndoRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { dataItemCardPadding } from "atoms/ui/DataItemCard";
import { MemberAvatar } from "atoms/ui/MemberAvatar/MemberAvatar";
import { translate } from "i18n/translate";
import { ActivityActorName } from "organisms/settings/ActivityActorName/ActivityActorName";
import { actionHoverInteractionSx } from "theme/actionHoverSx";
import {
  type ActivityActor,
  getActivityActorLabel,
} from "utils/activityLogDisplay";

export type ActivityLogRowProps = {
  actor: ActivityActor | null;
  actorUserId: string | null;
  /** 显示「撤回」按钮（可撤回且当前用户能写记录）。 */
  canUndo: boolean;
  onOpen: () => void;
  onUndo: () => void;
  targetText: string;
  time: string;
  undone: boolean;
  verb: string;
};

/** 操作记录一行：谁 · 做了什么 · 对象，右侧时间与撤回。 */
export function ActivityLogRow({
  actor,
  actorUserId,
  canUndo,
  onOpen,
  onUndo,
  targetText,
  time,
  undone,
  verb,
}: ActivityLogRowProps) {
  const actorName = getActivityActorLabel(actor);
  return (
    <Stack direction="row" sx={{ alignItems: "center", position: "relative" }}>
      <ButtonBase
        aria-label={`${actorName} ${verb} ${targetText}`}
        disableRipple
        onClick={onOpen}
        sx={[rowButtonSx, actionHoverInteractionSx]}
      >
        <MemberAvatar
          avatarUrl={actor?.avatarUrl}
          color={actor?.color ?? null}
          name={actor?.name ?? actorName}
          seed={actor?.userId ?? actorUserId ?? actorName}
        />
        <Stack
          spacing={0.25}
          sx={{ flex: 1, minWidth: 0, opacity: undone ? 0.55 : 1 }}
        >
          <Typography component="span" noWrap>
            <ActivityActorName actor={actor} /> {verb}
          </Typography>
          <Typography
            component="span"
            noWrap
            sx={{ color: "text.secondary" }}
            variant="body2"
          >
            {targetText}
          </Typography>
        </Stack>
        <Stack spacing={0.5} sx={trailingSx}>
          <Typography sx={{ color: "text.secondary" }} variant="caption">
            {time}
          </Typography>
          {undone ? (
            <Chip
              label={translate("activityLog.undone")}
              size="small"
              variant="outlined"
            />
          ) : canUndo ? (
            // 占位，真正的按钮叠在上面，避免按钮嵌套在整行按钮里。
            <Box sx={{ height: 24 }} />
          ) : null}
        </Stack>
      </ButtonBase>
      {canUndo && !undone ? (
        <Button
          onClick={onUndo}
          size="small"
          startIcon={<UndoRoundedIcon />}
          sx={undoButtonSx}
        >
          {translate("activityLog.undo")}
        </Button>
      ) : null}
    </Stack>
  );
}

const rowButtonSx = {
  alignItems: "center",
  color: "text.primary",
  display: "flex",
  gap: 1.25,
  justifyContent: "flex-start",
  p: dataItemCardPadding,
  textAlign: "left",
  width: "100%",
} as const;

const trailingSx = {
  alignItems: "flex-end",
  alignSelf: "stretch",
  flexShrink: 0,
  justifyContent: "space-between",
} as const;

const undoButtonSx = {
  bottom: { xs: 8, sm: 10 },
  minWidth: 0,
  position: "absolute",
  px: 1,
  py: 0,
  right: { xs: 4, sm: 6 },
} as const;
