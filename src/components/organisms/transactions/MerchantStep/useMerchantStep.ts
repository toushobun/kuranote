"use client";
import { useState } from "react";
import { normalizeSearchText } from "utils/merchants";
import { flowMessages as m } from "config/transactionStepFlowMessages";
import type { MerchantStepProps } from "./MerchantStep.types";

export function useMerchantStep({
  merchants,
  merchantTags,
  frequentMerchants,
}: Pick<MerchantStepProps, "merchants" | "merchantTags" | "frequentMerchants">) {
  const [search, setSearch] = useState("");
  const keyword = search.trim();
  const unique = [...new Map(merchants.map((merchant) => [merchant.id, merchant])).values()];
  const filtered = unique.filter((merchant) =>
    normalizeSearchText(merchant.name).includes(normalizeSearchText(keyword)),
  );
  const frequent = frequentMerchants.flatMap((item) =>
    unique.filter((merchant) => merchant.id === item.merchantId),
  );
  const sections = [
    { key: "frequent", label: m.frequentShort, title: m.frequent, merchants: frequent, tagId: undefined },
    ...[...merchantTags].sort((a, b) => a.sort_order - b.sort_order).map((tag) => ({
      key: tag.id,
      label: tag.name,
      title: `${tag.icon} ${tag.name}`,
      merchants: unique.filter((merchant) => merchant.tags.some((item) => item.id === tag.id)),
      tagId: tag.id,
    })),
    { key: "other", label: m.otherMerchants, title: m.otherMerchants, merchants: unique.filter((merchant) => merchant.tags.length === 0), tagId: undefined },
  ].filter((section) => section.merchants.length > 0);
  return { search, setSearch, keyword, filtered, sections };
}
