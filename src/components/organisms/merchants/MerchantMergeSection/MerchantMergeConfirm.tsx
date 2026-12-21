"use client";

import HeightRoundedIcon from "@mui/icons-material/HeightRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { merchantMergeText } from "config/merchantText";
import { designTokens } from "theme/theme";

export type MerchantMergeSide = {
  displayName: string;
  iconUrl: string | null;
  id: string;
  /** 正式名。 */
  name: string;
  recordCount: number;
};

type MerchantMergeConfirmProps = {
  /** 合并到还没添加的预设商家（#1250）：标出会先添加到账本。 */
  intoPreset?: boolean;
  name: string;
  onNameChange: (name: string) => void;
  source: MerchantMergeSide;
  target: MerchantMergeSide;
};

function MergeSide({ side }: { side: MerchantMergeSide }) {
  return (
    <Stack spacing={0.5} sx={{ alignItems: "center", flex: 1, minWidth: 0 }}>
      <EntityAvatar
        iconUrl={side.iconUrl}
        kind="merchant"
        name={side.displayName}
        size={48}
        toneKey={side.id}
      />
      <Typography noWrap sx={{ fontWeight: 700, maxWidth: "100%" }}>
        {side.displayName}
      </Typography>
      <Typography color="textSecondary" variant="caption">
        {merchantMergeText.sideCount(side.recordCount)}
      </Typography>
    </Stack>
  );
}

/** 确认合并：选择合并后名称，并说明合并会怎么处理。 */
export function MerchantMergeConfirm({
  intoPreset = false,
  name,
  onNameChange,
  source,
  target,
}: MerchantMergeConfirmProps) {
  const keptAlias = name === target.name ? source.name : target.name;
  const notes = [
    merchantMergeText.recordsMoved(
      source.displayName,
      target.displayName,
      source.recordCount,
      source.recordCount + target.recordCount,
    ),
    merchantMergeText.aliasKept(keptAlias),
    merchantMergeText.detailsKept(target.displayName, source.displayName),
    merchantMergeText.irreversible,
  ];

  return (
    <Stack spacing={2}>
      {intoPreset ? (
        <Chip
          color="primary"
          label={merchantMergeText.presetBadge}
          size="small"
          sx={{ alignSelf: "flex-end" }}
          variant="outlined"
        />
      ) : null}
      <Stack direction="row" sx={{ alignItems: "center" }}>
        <MergeSide side={source} />
        {/* 两个商家合在一起，不分方向：横放的双向箭头 */}
        <HeightRoundedIcon color="action" sx={{ transform: "rotate(90deg)" }} />
        <MergeSide side={target} />
      </Stack>
      <Stack spacing={0.5}>
        <Typography
          component="h3"
          id="merchant-merge-name-title"
          sx={{ fontWeight: 700 }}
          variant="body2"
        >
          {merchantMergeText.nameTitle}
        </Typography>
        <RadioGroup
          aria-labelledby="merchant-merge-name-title"
          onChange={(event) => onNameChange(event.target.value)}
          value={name}
        >
          {[target.name, source.name].map((option) => (
            <FormControlLabel
              control={<Radio />}
              key={option}
              label={option}
              value={option}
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
