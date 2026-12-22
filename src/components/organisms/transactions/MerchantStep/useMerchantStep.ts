"use client";
import { useState } from "react";
import { findMerchantKeywordMatch } from "utils/merchants";
import { flowMessages as m } from "config/transactionStepFlowMessages";
import type { MerchantStepProps } from "./MerchantStep.types";

export function useMerchantStep({
  merchants,
  merchantTags,
  frequentMerchants,
  selectedMerchantId,
}: Pick<
  MerchantStepProps,
  "merchants" | "merchantTags" | "frequentMerchants" | "selectedMerchantId"
>) {
  const [search, setSearch] = useState("");
  const keyword = search.trim();
  const byId = new Map(merchants.map((merchant) => [merchant.id, merchant]));
  const unique = [...byId.values()];
  const filtered = unique.flatMap((merchant) => {
    const match = findMerchantKeywordMatch(
      merchant.searchTexts,
      keyword,
      merchant.name,
    );
    return match
      ? [
          {
            merchant,
            subtitle:
              match.text === merchant.name
                ? undefined
                : m.merchantSearchMatch[match.kind](match.text),
          },
        ]
      : [];
  });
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
      icon: undefined,
      merchants: frequent,
      tagId: undefined,
    },
    ...tags.map((tag) => ({
      key: tag.id,
      label: tag.name,
      title: tag.name,
      icon: tag.icon,
      merchants: unique.filter((merchant) =>
        merchant.tags.some((item) => item.id === tag.id),
      ),
      tagId: tag.id,
    })),
    {
      key: "other",
      label: m.otherMerchants,
      title: m.otherMerchants,
      icon: undefined,
      merchants: unique.filter((merchant) => merchant.tags.length === 0),
      tagId: undefined,
    },
  ].filter((section) => section.merchants.length > 0);
  // 已选商家优先定位到它所属的标签段（「其他」也算），不在任何分类段时才用「常用」。
  const containsSelected = (section: (typeof sections)[number]) =>
    section.merchants.some((merchant) => merchant.id === selectedMerchantId);
  const selectedSectionKey = selectedMerchantId
    ? (
        sections.find(
          (section) => section.key !== "frequent" && containsSelected(section),
        ) ?? sections.find(containsSelected)
      )?.key
    : undefined;
  return {
    search,
    setSearch,
    keyword,
    filtered,
    sections,
    selectedSectionKey,
  };
}
