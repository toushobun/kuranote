import type { TransactionRecordMeta } from "internal/transaction";

/** 编辑页「记录 / 修改」（#712）：鄧淞文记下、小布改过的记录。 */
export const recordMetaFixture: TransactionRecordMeta = {
  createdAt: "2026-10-29T03:20:00.000Z",
  createdByName: "鄧淞文",
  createdViaApiToken: false,
  importSource: null,
  updated: {
    at: "2026-12-25T00:12:00.000Z",
    byName: "小布",
    viaApiToken: false,
  },
};
