"use client";
import { useState } from "react";
import { defaultFrequentMerchantCount } from "internal/user";
import { matchMerchantKeyword } from "utils/merchants";
import { translate } from "i18n/translate";
import type { MerchantStepProps } from "./MerchantStep.types";

export function useMerchantStep({
  merchants,
  merchantTags,
  frequentMerchants,
  frequentCount = defaultFrequentMerchantCount,
  selectedMerchantId,
}: Pick<
  MerchantStepProps,
  | "merchants"
  | "merchantTags"
  | "frequentMerchants"
  | "frequentCount"
  | "selectedMerchantId"
>) {
  const [search, setSearch] = useState("");
  const keyword = search.trim();
  const byId = new Map(merchants.map((merchant) => [merchant.id, merchant]));
  const unique = [...byId.values()];
  const filtered = unique.flatMap((merchant) => {
    const match = matchMerchantKeyword(
      merchant.searchTexts,
      keyword,
      merchant.name,
    );
    return match ? [{ merchant, subtitle: match.caption }] : [];
  });
  const frequent = frequentMerchants
    .flatMap((item) => {
      const merchant = byId.get(item.merchantId);
      return merchant ? [merchant] : [];
    })
    .slice(0, frequentCount);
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
      label: translate("transactionStepFlow.flow.frequentShort"),
      title: translate("transactionStepFlow.flow.frequent"),
      icon: undefined,
      merchants: frequent,
    },
    ...tags.map((tag) => ({
      key: tag.id,
      label: tag.name,
      title: tag.name,
      icon: tag.icon,
      merchants: unique.filter((merchant) =>
        merchant.tags.some((item) => item.id === tag.id),
      ),
    })),
    {
      key: "other",
      label: translate("transactionStepFlow.flow.otherMerchants"),
      title: translate("transactionStepFlow.flow.otherMerchants"),
      icon: undefined,
      merchants: unique.filter((merchant) => merchant.tags.length === 0),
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
