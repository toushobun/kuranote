"use client";

import { DataItemCard } from "atoms/ui/DataItemCard";
import { dataItemCardListRowInsetSx } from "molecules/ui/listRowInset";
import { translate } from "i18n/translate";
import { SearchNoResults } from "molecules/ui/SearchNoResults";
import { MerchantRow } from "organisms/merchants/MerchantRow/MerchantRow";
import type { Merchant } from "types/merchants";
import { getMerchantSearchTexts, matchMerchantKeyword } from "utils/merchants";

type MerchantSearchResultsProps = {
  canManageMerchants: boolean;
  keyword: string;
  merchants: Merchant[];
  /** 点进商家后「返回」回到的网址（带搜索词的列表）。 */
  returnTo?: string;
};

/** 搜索商家时不分组，平铺命中的商家；小字写分类和命中的别名 / 备注。 */
export function MerchantSearchResults({
  canManageMerchants,
  keyword,
  merchants,
  returnTo,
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
        : translate("merchant.untaggedCategory");
    return [
      {
        caption: [tagNames, match.caption].filter(Boolean).join(" · "),
        merchant,
      },
    ];
  });

  if (results.length === 0) {
    return <SearchNoResults />;
  }

  return (
    <DataItemCard
      data-testid="merchant-search-results"
      disablePadding
      sx={[{ py: 0.5 }, dataItemCardListRowInsetSx]}
    >
      {results.map(({ caption, merchant }) => (
        <MerchantRow
          canManageMerchants={canManageMerchants}
          caption={caption}
          key={merchant.id}
          merchant={merchant}
          returnTo={returnTo}
        />
      ))}
    </DataItemCard>
  );
}
