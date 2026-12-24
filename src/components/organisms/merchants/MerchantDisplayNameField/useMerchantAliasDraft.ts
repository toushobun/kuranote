import { useState } from "react";

import {
  newMerchantAliasIdPrefix,
  type MerchantAliasDraft,
} from "organisms/merchants/MerchantDisplayNameDrawer/MerchantDisplayNameDrawer";
import type { MerchantAlias } from "types/merchants";

/** 商家表单里的别名与显示名草稿：新增页从空开始，编辑页从已有别名开始，保存时一起提交。 */
export function useMerchantAliasDraft(initialAliases: MerchantAlias[] = []) {
  const [aliases, setAliases] = useState<MerchantAliasDraft[]>(() =>
    initialAliases.map(({ id, alias }) => ({ id, alias })),
  );
  const [preferredAliasId, setPreferredAliasId] = useState<string | null>(
    () => initialAliases.find((alias) => alias.is_preferred)?.id ?? null,
  );
  const activeAliasIds = new Set(aliases.map((alias) => alias.id));

  return {
    aliases,
    preferredAliasId,
    addedAliases: aliases
      .filter((alias) => alias.id.startsWith(newMerchantAliasIdPrefix))
      .map((alias) => alias.alias),
    archivedAliasIds: initialAliases
      .filter((alias) => !activeAliasIds.has(alias.id))
      .map((alias) => alias.id),
    preferredAlias:
      aliases.find((alias) => alias.id === preferredAliasId)?.alias ?? null,
    snapshot: [aliases, preferredAliasId] as const,
    apply(nextAliases: MerchantAliasDraft[], nextPreferredId: string | null) {
      setAliases(nextAliases);
      setPreferredAliasId(nextPreferredId);
    },
  };
}

export type MerchantAliasDraftState = ReturnType<typeof useMerchantAliasDraft>;
