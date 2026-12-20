import type {
  SuishoujiIncomeExpenseRow,
  SuishoujiMerchantSource,
  SuishoujiNoteMerchantGroup,
} from "internal/dataImport/entity/suishouji";
import { isLikelyMerchantName } from "internal/dataImport/util/suishouji/isLikelyMerchantName";

// 随手记备注里常见的「商家名 + 备注」写法：用中英文逗号、顿号或空格隔开。
const noteSeparatorPattern = /[，,、\s]+/u;

export function splitSuishoujiNote(note: string) {
  const match = noteSeparatorPattern.exec(note);
  if (!match) return { head: note, rest: "" };
  return {
    head: note.slice(0, match.index),
    rest: note.slice(match.index + match[0].length).trim(),
  };
}

const lower = (text: string) => text.toLowerCase();

/**
 * 识别「商家」栏为空的收支记录备注里的商家（#876）：
 * - 整句或开头一段与认识的商家（文件商家栏、账本商家及别名、预设商家）同名 → 认识的商家，
 *   剩下的部分作为备注；
 * - 其余备注把开头一段当作「可能是商家」，由用户勾选后才采用；明显不像商家的
 *   （数字、人名、称谓、商品等泛称、分类名）不列出，按没有商家处理；
 * - 备注也为空 → 没有商家。
 * 同样写法（不区分大小写）的行合为一组；`sources` 与 `rows` 一一对应。
 */
export function recognizeNoteMerchants(
  rows: readonly SuishoujiIncomeExpenseRow[],
  knownMerchantNames: Iterable<string>,
): {
  groups: SuishoujiNoteMerchantGroup[];
  sources: SuishoujiMerchantSource[];
} {
  // 文件商家栏的写法优先，作为识别结果的商家名。
  const canonicalByLower = new Map<string, string>();
  for (const row of rows) {
    if (row.merchant && !canonicalByLower.has(lower(row.merchant)))
      canonicalByLower.set(lower(row.merchant), row.merchant);
  }
  for (const name of knownMerchantNames) {
    const trimmed = name.trim();
    if (trimmed && !canonicalByLower.has(lower(trimmed)))
      canonicalByLower.set(lower(trimmed), trimmed);
  }

  const categoryNames = new Set(
    rows.flatMap((row) => [row.parentCategoryName, row.childCategoryName]),
  );
  const groupsByKey = new Map<string, SuishoujiNoteMerchantGroup>();
  const sources = rows.map((row): SuishoujiMerchantSource => {
    if (row.merchant) return { kind: "column", merchantName: row.merchant };
    if (!row.note) return { kind: "none" };

    const { head, rest } = splitSuishoujiNote(row.note);
    const wholeKnown = canonicalByLower.get(lower(row.note));
    const headKnown = rest ? canonicalByLower.get(lower(head)) : undefined;
    const known = wholeKnown ?? headKnown;
    // 不认识、又明显不像商家（数字、人名、泛称等）的不列为候选，备注原样保留。
    if (!known && !isLikelyMerchantName(head, categoryNames))
      return { kind: "none" };
    const merchantName = known ?? head;
    const restNote = wholeKnown ? "" : rest;
    const key = lower(merchantName);
    const group = groupsByKey.get(key);
    if (group) group.rowCount += 1;
    else
      groupsByKey.set(key, {
        example: { note: row.note, restNote },
        key,
        known: Boolean(known),
        merchantName,
        rowCount: 1,
      });
    return { groupKey: key, kind: "note", restNote };
  });

  const groups = [...groupsByKey.values()].sort(
    (left, right) =>
      right.rowCount - left.rowCount ||
      left.merchantName.localeCompare(right.merchantName),
  );
  return { groups, sources };
}
