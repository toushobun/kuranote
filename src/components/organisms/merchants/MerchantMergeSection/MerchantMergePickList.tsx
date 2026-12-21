"use client";

import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { merchantMergeText } from "config/merchantText";
import { regionPresetMessages } from "config/regionPresetMessages";
import { PickerSearchField } from "molecules/transactions/PickerSearchField/PickerSearchField";
import { ListRowButton } from "molecules/ui/ListRowButton";
import type {
  MerchantMergeOption,
  MerchantMergePresetOption,
  MerchantSearchText,
} from "internal/merchant";
import { matchesMerchantKeyword } from "utils/merchants";

type MerchantMergePickListProps = {
  onSelect: (option: MerchantMergeOption) => void;
  onSelectPreset: (preset: MerchantMergePresetOption) => void;
  options: readonly MerchantMergeOption[];
  presets: readonly MerchantMergePresetOption[];
  sourceName: string;
};

type PickRow = {
  caption: string;
  iconUrl: string | null;
  id: string;
  name: string;
  onClick: () => void;
  searchTexts: readonly MerchantSearchText[];
  similar: boolean;
};

type PickTab = "ledger" | "preset";

/** 「与哪个商家合并」：在账本里的商家或还没添加的预设商家中搜索并选择（#1250）。 */
export function MerchantMergePickList({
  onSelect,
  onSelectPreset,
  options,
  presets,
  sourceName,
}: MerchantMergePickListProps) {
  const [tab, setTab] = useState<PickTab>("ledger");
  const [keyword, setKeyword] = useState("");
  const isPreset = tab === "preset";
  const rows: PickRow[] = isPreset
    ? presets.map((preset) => ({
        caption: merchantMergeText.presetCaption(
          preset.tagNames,
          preset.regions.map((region) => regionPresetMessages.names[region]),
        ),
        iconUrl: preset.iconUrl,
        id: preset.key,
        name: preset.name,
        onClick: () => onSelectPreset(preset),
        searchTexts: preset.searchTexts,
        similar: preset.similar,
      }))
    : options.map((option) => ({
        caption: merchantMergeText.recordCount(option.recordCount),
        iconUrl: option.iconUrl,
        id: option.id,
        name: option.displayName,
        onClick: () => onSelect(option),
        searchTexts: option.searchTexts,
        similar: option.similar,
      }));
  const visibleRows = rows.filter((row) =>
    matchesMerchantKeyword(row.searchTexts, keyword),
  );
  const trimmedKeyword = keyword.trim();

  return (
    <Stack spacing={1.5}>
      <Typography color="textSecondary" variant="body2">
        {merchantMergeText.pickDescription(sourceName)}
      </Typography>
      <Tabs
        onChange={(_, value: PickTab) => {
          setTab(value);
          setKeyword("");
        }}
        sx={{ borderBottom: 1, borderColor: "divider", minHeight: 40 }}
        value={tab}
        variant="fullWidth"
      >
        <Tab
          label={merchantMergeText.ledgerTab}
          sx={{ minHeight: 40 }}
          value="ledger"
        />
        <Tab
          label={merchantMergeText.presetTab}
          sx={{ minHeight: 40 }}
          value="preset"
        />
      </Tabs>
      <PickerSearchField
        onChange={setKeyword}
        placeholder={
          isPreset
            ? merchantMergeText.presetSearchPlaceholder
            : merchantMergeText.searchPlaceholder
        }
        value={keyword}
      />
      {isPreset ? (
        <Typography color="textSecondary" variant="caption">
          {merchantMergeText.presetHint}
        </Typography>
      ) : null}
      {visibleRows.length === 0 ? (
        <Typography color="textSecondary" sx={{ py: 2 }} variant="body2">
          {trimmedKeyword
            ? merchantMergeText.emptySearch(trimmedKeyword)
            : isPreset
              ? merchantMergeText.emptyPresets
              : merchantMergeText.emptyOptions}
        </Typography>
      ) : (
        <Stack spacing={0.5}>
          {visibleRows.map((row) => (
            <ListRowButton
              avatar={
                <EntityAvatar
                  iconUrl={row.iconUrl}
                  kind="merchant"
                  name={row.name}
                  size={44}
                  toneKey={row.id}
                />
              }
              key={row.id}
              onClick={row.onClick}
              subtitle={
                <Typography color="textSecondary" variant="caption">
                  {[
                    row.caption,
                    row.similar ? merchantMergeText.similarHint : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Typography>
              }
              title={row.name}
            />
          ))}
        </Stack>
      )}
    </Stack>
  );
}
