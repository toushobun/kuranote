"use client";

import Chip from "@mui/material/Chip";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { translate } from "i18n/translate";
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
    caption: translate("merchant.merge.sideCount", {
      count: String(side.recordCount),
    }),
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
            label={translate("merchant.merge.presetBadge")}
            size="small"
            sx={{ alignSelf: "flex-end" }}
            variant="outlined"
          />
        ) : null
      }
      choiceTitle={translate("merchant.merge.nameTitle")}
      choices={[target.name, source.name].map((option) => ({
        label: option,
        value: option,
      }))}
      notes={[
        translate("merchant.merge.recordsMoved", {
          source: source.displayName,
          count: String(source.recordCount),
          target: target.displayName,
          total: String(source.recordCount + target.recordCount),
        }),
        translate("merchant.merge.aliasKept", { name: keptAlias }),
        translate("merchant.merge.irreversible"),
      ]}
      onChoiceChange={onNameChange}
      source={toConfirmSide(source)}
      target={toConfirmSide(target)}
      value={name}
    />
  );
}
