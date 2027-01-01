"use client";

import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { translate } from "i18n/translate";
import { regionPresetMessages } from "config/regionPresetMessages";
import { PickerSearchField } from "molecules/transactions/PickerSearchField/PickerSearchField";
import { ListRowButton } from "molecules/ui/ListRowButton";
import type {
  MerchantMergeOption,
  MerchantMergePresetOption,
  MerchantSearchText,
} from "internal/merchant";
import { matchesMerchantKeyword } from "utils/merchants";
import { SearchNoResults } from "molecules/ui/SearchNoResults";

type MerchantMergePickListProps = {
  onSelect: (option: MerchantMergeOption) => void;
  onSelectPreset: (preset: MerchantMergePresetOption) => void;
  options: readonly MerchantMergeOption[];
  presets: readonly MerchantMergePresetOption[];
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
}: MerchantMergePickListProps) {
  const [tab, setTab] = useState<PickTab>("ledger");
  const [keyword, setKeyword] = useState("");
  const isPreset = tab === "preset";
  const rows: PickRow[] = isPreset
    ? presets.map((preset) => ({
        caption: [
          preset.tagNames.join("、"),
          preset.regions
            .map((region) => regionPresetMessages.names[region])
            .join("、"),
        ]
          .filter(Boolean)
          .join(" · "),
        iconUrl: preset.iconUrl,
        id: preset.key,
        name: preset.name,
        onClick: () => onSelectPreset(preset),
        searchTexts: preset.searchTexts,
        similar: preset.similar,
      }))
    : options.map((option) => ({
        caption: translate("merchant.merge.recordCount", {
          count: String(option.recordCount),
        }),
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
          label={translate("merchant.merge.ledgerTab")}
          sx={{ minHeight: 40 }}
          value="ledger"
        />
        <Tab
          label={translate("merchant.merge.presetTab")}
          sx={{ minHeight: 40 }}
          value="preset"
        />
      </Tabs>
      <PickerSearchField
        onChange={setKeyword}
        placeholder={
          isPreset
            ? translate("merchant.merge.presetSearchPlaceholder")
            : translate("merchant.merge.searchPlaceholder")
        }
        value={keyword}
      />
      {visibleRows.length === 0 ? (
        trimmedKeyword ? (
          <SearchNoResults />
        ) : (
          <Typography color="textSecondary" sx={{ py: 2 }} variant="body2">
            {isPreset
              ? translate("merchant.merge.emptyPresets")
              : translate("merchant.merge.emptyOptions")}
          </Typography>
        )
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
                    row.similar ? translate("merchant.merge.similarHint") : "",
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
