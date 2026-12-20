"use client";

import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { merchantMergeText } from "config/merchantText";
import { PickerSearchField } from "molecules/transactions/PickerSearchField/PickerSearchField";
import { ListRowButton } from "molecules/ui/ListRowButton";
import type { MerchantMergeOption } from "internal/merchant";
import { matchesMerchantKeyword } from "utils/merchants";

type MerchantMergePickListProps = {
  onSelect: (option: MerchantMergeOption) => void;
  options: readonly MerchantMergeOption[];
  sourceName: string;
};

/** 「合并到哪个商家」：搜索并选择目标商家。 */
export function MerchantMergePickList({
  onSelect,
  options,
  sourceName,
}: MerchantMergePickListProps) {
  const [keyword, setKeyword] = useState("");
  const visibleOptions = options.filter((option) =>
    matchesMerchantKeyword(option.searchTexts, keyword),
  );

  return (
    <Stack spacing={1.5}>
      <Typography color="textSecondary" variant="body2">
        {merchantMergeText.pickDescription(sourceName)}
      </Typography>
      <PickerSearchField
        onChange={setKeyword}
        placeholder={merchantMergeText.searchPlaceholder}
        value={keyword}
      />
      {visibleOptions.length === 0 ? (
        <Typography color="textSecondary" sx={{ py: 2 }} variant="body2">
          {keyword.trim()
            ? merchantMergeText.emptySearch(keyword.trim())
            : merchantMergeText.emptyOptions}
        </Typography>
      ) : (
        <Stack spacing={0.5}>
          {visibleOptions.map((option) => (
            <ListRowButton
              avatar={
                <EntityAvatar
                  iconUrl={option.iconUrl}
                  kind="merchant"
                  name={option.displayName}
                  size={44}
                  toneKey={option.id}
                />
              }
              key={option.id}
              onClick={() => onSelect(option)}
              subtitle={
                <Typography color="textSecondary" variant="caption">
                  {merchantMergeText.recordCount(option.recordCount)}
                  {option.similar ? ` · ${merchantMergeText.similarHint}` : ""}
                </Typography>
              }
              title={option.displayName}
            />
          ))}
        </Stack>
      )}
    </Stack>
  );
}
