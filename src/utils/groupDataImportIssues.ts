import type {
  ImportExecutionDetail,
  ImportValidationIssue,
} from "internal/dataImport";

type Sheet = ImportExecutionDetail["sheet"];

export type GroupedImportIssue = {
  sheet?: Sheet;
  /** 显示用的表名；随手记导入时为原文件的表名（如「支出」）。 */
  sheetLabel?: string;
  column?: string;
  reason: string;
  rows: number[];
};

/** 把导入表格的行号换算成原文件的表名与行号（随手记导入用）。 */
export type ImportRowOriginResolver = (
  sheet: Sheet,
  rowNumber: number,
) => { rowNumber: number; sheetLabel: string } | undefined;

function resolveOrigins(
  items: GroupedImportIssue[],
  rowOrigin: ImportRowOriginResolver | undefined,
) {
  if (!rowOrigin) return items;
  return items.flatMap((item) =>
    item.rows.length && item.sheet
      ? item.rows.map((row) => {
          const origin = rowOrigin(item.sheet!, row);
          return origin
            ? {
                ...item,
                rows: [origin.rowNumber],
                sheetLabel: origin.sheetLabel,
              }
            : { ...item, rows: [row] };
        })
      : [item],
  );
}

function groupRows(
  sourceItems: GroupedImportIssue[],
  rowOrigin?: ImportRowOriginResolver,
) {
  const groups: GroupedImportIssue[] = [];
  const byKey = new Map<string, GroupedImportIssue>();
  for (const item of resolveOrigins(sourceItems, rowOrigin)) {
    if (!item.rows.length) {
      groups.push(item);
      continue;
    }
    const key = JSON.stringify([
      item.sheetLabel ?? item.sheet,
      item.column,
      item.reason,
    ]);
    const existing = byKey.get(key);
    if (existing) {
      existing.rows.push(...item.rows);
    } else {
      const group = { ...item, rows: [...item.rows] };
      byKey.set(key, group);
      groups.push(group);
    }
  }
  return groups.map((group) => ({
    ...group,
    rows: [...new Set(group.rows)].sort((left, right) => left - right),
  }));
}

export function groupValidationIssues(
  issues: ImportValidationIssue[],
  rowOrigin?: ImportRowOriginResolver,
) {
  return groupRows(
    issues.map((issue) => ({
      sheet: issue.sheet,
      reason: issue.message,
      ...(issue.kind === "row"
        ? { column: issue.column, rows: [issue.rowNumber] }
        : { rows: [] }),
    })),
    rowOrigin,
  );
}

export function groupExecutionIssues(
  details: (ImportExecutionDetail & { sheetLabel?: string })[],
  rowOrigin?: ImportRowOriginResolver,
) {
  return groupRows(
    // 后台导入（#1242）的明细已换算成原文件的表名与行号（sheetLabel）。
    details.map(({ sheet, sheetLabel, reason, rowNumbers }) => ({
      sheet,
      ...(sheetLabel ? { sheetLabel } : {}),
      reason,
      rows: rowNumbers,
    })),
    rowOrigin,
  );
}
