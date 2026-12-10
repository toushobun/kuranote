"use client";
import { useState } from "react";
import { normalizeSearchText } from "utils/merchants";
import { flowMessages as m } from "config/transactionStepFlowMessages";
import type { MerchantStepProps } from "./MerchantStep.types";

export function useMerchantStep({
  merchants,
  merchantTags,
  frequentMerchants,
}: Pick<
  MerchantStepProps,
  "merchants" | "merchantTags" | "frequentMerchants"
>) {
  const [search, setSearch] = useState("");
  const keyword = search.trim();
  const byId = new Map(merchants.map((merchant) => [merchant.id, merchant]));
  const unique = [...byId.values()];
  const normalizedKeyword = normalizeSearchText(keyword);
  const filtered = unique.filter((merchant) =>
    normalizeSearchText(merchant.name).includes(normalizedKeyword),
  );
  const frequent = frequentMerchants.flatMap((item) => {
    const merchant = byId.get(item.merchantId);
    return merchant ? [merchant] : [];
  });
  // 预设添加后的刷新可能先收到商家数据，再收到标签列表。
  const allTags = [
    ...unique.flatMap((merchant) => merchant.tags),
    ...merchantTags,
  ];
  const tags = [...new Map(allTags.map((tag) => [tag.id, tag])).values()].sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  const sections = [
    {
      key: "frequent",
      label: m.frequentShort,
      title: m.frequent,
      merchants: frequent,
      tagId: undefined,
    },
    ...tags.map((tag) => ({
      key: tag.id,
      label: tag.name,
      title: `${tag.icon} ${tag.name}`,
      merchants: unique.filter((merchant) =>
        merchant.tags.some((item) => item.id === tag.id),
      ),
      tagId: tag.id,
    })),
    {
      key: "other",
      label: m.otherMerchants,
      title: m.otherMerchants,
      merchants: unique.filter((merchant) => merchant.tags.length === 0),
      tagId: undefined,
    },
  ].filter((section) => section.merchants.length > 0);
  return { search, setSearch, keyword, filtered, sections };
}
