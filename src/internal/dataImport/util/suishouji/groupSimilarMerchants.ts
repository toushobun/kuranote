import type {
  SuishoujiImportDecisions,
  SuishoujiMerchantSource,
  SuishoujiSimilarMerchantGroup,
} from "internal/dataImport/entity/suishouji";
import { getMerchantNameSimilarityKey } from "utils/merchants";

/** 每行导入时的商家名（合并写法相近的商家之前）；没有商家为空字符串。 */
export function resolveSuishoujiMerchantNames(
  sources: readonly SuishoujiMerchantSource[],
  acceptedNoteMerchants: SuishoujiImportDecisions["acceptedNoteMerchants"],
): string[] {
  return sources.map((source) =>
    source.kind === "column"
      ? source.merchantName
      : source.kind === "note"
        ? (acceptedNoteMerchants.get(source.groupKey) ?? "")
        : "",
  );
}

/**
 * 把文件里的商家名按写法相近分组（#1238）：忽略全角半角、大小写、空格与末尾数字。
 * 只差大小写的写法导入时本来就是同一个商家，算作一种写法。
 * 账本里已有、且与文件写法相近的名称也列进组里，可以选它作为合并后的名称。
 * 一组里至少要有一个账本里还没有的文件写法，且至少两种写法，才需要用户决定。
 */
export function groupSimilarSuishoujiMerchants(
  merchantNames: readonly string[],
  ledgerMerchantNames: readonly string[],
): SuishoujiSimilarMerchantGroup[] {
  const ledgerByLower = new Map(
    ledgerMerchantNames.map((name) => [name.toLowerCase(), name]),
  );
  const groups = new Map<
    string,
    Map<string, SuishoujiSimilarMerchantGroup["names"][number]>
  >();
  const entryOf = (name: string) => {
    const key = getMerchantNameSimilarityKey(name);
    const group = groups.get(key) ?? new Map();
    groups.set(key, group);
    const lower = name.toLowerCase();
    const entry = group.get(lower) ?? {
      existing: ledgerByLower.has(lower),
      name: ledgerByLower.get(lower) ?? name,
      rowCount: 0,
    };
    group.set(lower, entry);
    return entry;
  };
  for (const name of merchantNames) {
    if (name) entryOf(name).rowCount += 1;
  }
  for (const name of ledgerMerchantNames) {
    if (groups.has(getMerchantNameSimilarityKey(name))) entryOf(name);
  }

  return [...groups.entries()]
    .map(([key, names]) => ({
      key,
      names: [...names.values()].sort(
        (a, b) =>
          Number(b.existing) - Number(a.existing) || b.rowCount - a.rowCount,
      ),
    }))
    .filter(
      ({ names }) =>
        names.length > 1 &&
        names.some((name) => !name.existing && name.rowCount > 0),
    );
}

/** 勾选合并的组选定的名称；选的名称已不在组里（例如改了备注商家）时视为没勾选。 */
function chosenNameOf(
  group: SuishoujiSimilarMerchantGroup,
  selections: ReadonlyMap<string, string>,
) {
  const chosen = selections.get(group.key);
  return chosen && group.names.some(({ name }) => name === chosen)
    ? chosen
    : null;
}

/** 用户勾选合并的组：每种写法（小写）→ 合并后的名称。 */
export function buildMergedMerchantNames(
  groups: readonly SuishoujiSimilarMerchantGroup[],
  selections: ReadonlyMap<string, string>,
): Map<string, string> {
  const merged = new Map<string, string>();
  for (const group of groups) {
    const chosen = chosenNameOf(group, selections);
    if (!chosen) continue;
    for (const { name } of group.names) merged.set(name.toLowerCase(), chosen);
  }
  return merged;
}

/**
 * 导入前要准备好的合并商家：合并后的名称与要存为别名的其他写法。
 * 账本里已有的其他写法属于别的商家，不加为别名（避免同名歧义），以后可在商家管理里合并。
 */
export function listSuishoujiMerchantMerges(
  groups: readonly SuishoujiSimilarMerchantGroup[],
  selections: ReadonlyMap<string, string>,
): { aliases: string[]; name: string }[] {
  return groups.flatMap((group) => {
    const chosen = chosenNameOf(group, selections);
    if (!chosen) return [];
    const aliases = group.names
      .filter(
        (name) =>
          !name.existing && name.name.toLowerCase() !== chosen.toLowerCase(),
      )
      .map((name) => name.name);
    return aliases.length > 0 ? [{ aliases, name: chosen }] : [];
  });
}
