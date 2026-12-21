"use client";

import HeightRoundedIcon from "@mui/icons-material/HeightRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useId, type ReactNode } from "react";

import { designTokens } from "theme/theme";

export type MergeConfirmSide = {
  avatar: ReactNode;
  caption: string;
  name: string;
};

type MergeConfirmLayoutProps = {
  /** 两边上方的标记，例如「预设商家·将添加到账本」。 */
  badge?: ReactNode;
  choiceTitle: string;
  choices: readonly { label: ReactNode; value: string }[];
  notes: readonly string[];
  onChoiceChange: (value: string) => void;
  source: MergeConfirmSide;
  target: MergeConfirmSide;
  value: string;
};

function MergeSide({ side }: { side: MergeConfirmSide }) {
  return (
    <Stack spacing={0.5} sx={{ alignItems: "center", flex: 1, minWidth: 0 }}>
      {side.avatar}
      <Typography noWrap sx={{ fontWeight: 700, maxWidth: "100%" }}>
        {side.name}
      </Typography>
      <Typography color="textSecondary" variant="caption">
        {side.caption}
      </Typography>
    </Stack>
  );
}

/** 合并确认画面（商家、小分类共用）：两边 ↔、二选一、说明。 */
export function MergeConfirmLayout({
  badge,
  choiceTitle,
  choices,
  notes,
  onChoiceChange,
  source,
  target,
  value,
}: MergeConfirmLayoutProps) {
  const titleId = useId();

  return (
    <Stack spacing={2}>
      {badge}
      <Stack direction="row" sx={{ alignItems: "center" }}>
        <MergeSide side={source} />
        {/* 两边合在一起，不分方向：横放的双向箭头 */}
        <HeightRoundedIcon color="action" sx={{ transform: "rotate(90deg)" }} />
        <MergeSide side={target} />
      </Stack>
      <Stack spacing={0.5}>
        <Typography
          component="h3"
          id={titleId}
          sx={{ fontWeight: 700 }}
          variant="body2"
        >
          {choiceTitle}
        </Typography>
        <RadioGroup
          aria-labelledby={titleId}
          onChange={(event) => onChoiceChange(event.target.value)}
          value={value}
        >
          {choices.map((choice) => (
            <FormControlLabel
              control={<Radio />}
              key={choice.value}
              label={choice.label}
              value={choice.value}
            />
          ))}
        </RadioGroup>
      </Stack>
      <Stack
        component="ul"
        spacing={0.75}
        sx={{
          bgcolor: "action.hover",
          borderRadius: `${designTokens.radius.item}px`,
          listStyle: "none",
          m: 0,
          p: 1.5,
        }}
      >
        {notes.map((note) => (
          <Stack component="li" direction="row" key={note} spacing={0.75}>
            <InfoOutlinedIcon
              sx={{ color: "text.secondary", fontSize: 16, mt: "2px" }}
            />
            <Typography color="textSecondary" variant="body2">
              {note}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}
