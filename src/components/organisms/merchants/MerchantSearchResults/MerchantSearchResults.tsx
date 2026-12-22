"use client";

import { DataItemCard, dataItemCardPadding } from "atoms/ui/DataItemCard";
import { merchantText } from "config/merchantText";
import { MerchantEmptyState } from "organisms/merchants/MerchantEmptyState/MerchantEmptyState";
import { MerchantRow } from "organisms/merchants/MerchantRow/MerchantRow";
import type { Merchant } from "types/merchants";
import { getMerchantSearchTexts, matchMerchantKeyword } from "utils/merchants";

type MerchantSearchResultsProps = {
  canManageMerchants: boolean;
  keyword: string;
  merchants: Merchant[];
};

/** 搜索商家时不分组，平铺命中的商家；小字写分类和命中的别名 / 备注。 */
export function MerchantSearchResults({
  canManageMerchants,
  keyword,
  merchants,
}: MerchantSearchResultsProps) {
  const results = merchants.flatMap((merchant) => {
    const match = matchMerchantKeyword(
      getMerchantSearchTexts(merchant),
      keyword,
      merchant.display_name,
    );
    if (!match) return [];
    const tagNames =
      merchant.tags.length > 0
        ? merchant.tags.map((tag) => tag.name).join("、")
        : merchantText.untaggedCategory;
    return [
      {
        caption: [tagNames, match.caption].filter(Boolean).join(" · "),
        merchant,
      },
    ];
  });

  if (results.length === 0) {
    return <MerchantEmptyState keyword={keyword.trim()} kind="search" />;
  }

  return (
    <DataItemCard
      data-testid="merchant-search-results"
      disablePadding
      sx={{ px: dataItemCardPadding, py: 0.5 }}
    >
      {results.map(({ caption, merchant }) => (
        <MerchantRow
          canManageMerchants={canManageMerchants}
          caption={caption}
          key={merchant.id}
          merchant={merchant}
        />
      ))}
    </DataItemCard>
  );
}
