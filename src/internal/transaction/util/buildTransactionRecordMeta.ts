import type {
  AppUserSummaryDbRow,
  TransactionRecordDbRow,
} from "internal/db-types";
import type {
  TransactionImportSource,
  TransactionRecordMeta,
} from "internal/transaction/entity/transactionReadModels";

/** 编辑页「记录 / 修改」需要读取名字的成员（记录人与最后修改人）。 */
export function getRecordMetaUserIds(record: TransactionRecordDbRow) {
  return [
    ...new Set(
      [record.created_by, record.updated_by].filter(
        (id): id is string => typeof id === "string",
      ),
    ),
  ];
}

/**
 * 编辑页小票底部的「记录 / 修改」（#712）。
 * 修改时间与记录时间相同（保存后没再改过）时不显示「修改」；单人账本不写名字。
 * 经 API 令牌记下 / 修改的标出来（画面上名字后加「AI」小标）。
 */
export function buildTransactionRecordMeta({
  importSource,
  record,
  showNames,
  users,
}: {
  importSource: TransactionImportSource | null;
  record: TransactionRecordDbRow;
  showNames: boolean;
  users: AppUserSummaryDbRow[];
}): TransactionRecordMeta {
  const nameById = new Map(users.map((user) => [user.id, user.display_name]));
  const nameOf = (userId: string | null | undefined) =>
    showNames && userId ? (nameById.get(userId) ?? null) : null;
  const modified =
    record.updated_at !== undefined &&
    Date.parse(record.updated_at) > Date.parse(record.created_at);
  return {
    createdAt: record.created_at,
    createdByName: nameOf(record.created_by),
    createdViaApiToken: record.created_via_api_token === true,
    importSource,
    updated:
      modified && record.updated_at
        ? {
            at: record.updated_at,
            byName: nameOf(record.updated_by),
            viaApiToken: record.updated_via_api_token === true,
          }
        : null,
  };
}
