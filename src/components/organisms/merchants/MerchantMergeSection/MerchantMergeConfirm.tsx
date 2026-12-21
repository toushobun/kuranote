"use client";

import Chip from "@mui/material/Chip";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { merchantMergeText } from "config/merchantText";
import {
  MergeConfirmLayout,
  type MergeConfirmSide,
} from "molecules/ui/MergeConfirmLayout/MergeConfirmLayout";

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

function toConfirmSide(side: MerchantMergeSide): MergeConfirmSide {
  return {
    avatar: (
      <EntityAvatar
        iconUrl={side.iconUrl}
        kind="merchant"
        name={side.displayName}
        size={48}
        toneKey={side.id}
      />
    ),
    caption: merchantMergeText.sideCount(side.recordCount),
    name: side.displayName,
  };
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

  return (
    <MergeConfirmLayout
      badge={
        intoPreset ? (
          <Chip
            color="primary"
            label={merchantMergeText.presetBadge}
            size="small"
            sx={{ alignSelf: "flex-end" }}
            variant="outlined"
          />
        ) : null
      }
      choiceTitle={merchantMergeText.nameTitle}
      choices={[target.name, source.name].map((option) => ({
        label: option,
        value: option,
      }))}
      notes={[
        merchantMergeText.recordsMoved(
          source.displayName,
          target.displayName,
          source.recordCount,
          source.recordCount + target.recordCount,
        ),
        merchantMergeText.aliasKept(keptAlias),
        merchantMergeText.detailsKept(target.displayName, source.displayName),
        merchantMergeText.irreversible,
      ]}
      onChoiceChange={onNameChange}
      source={toConfirmSide(source)}
      target={toConfirmSide(target)}
      value={name}
    />
  );
}
