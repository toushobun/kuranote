import type { TransactionSearchView } from "internal/transaction/entity/transactionReadModels";

const searchQueryMaxLength = 80;

export function normalizeTransactionSearchQuery(value: string) {
  return value.trim().slice(0, searchQueryMaxLength);
}

export const emptyTransactionSearchView: TransactionSearchView = {
  groupView: {
    groupBy: "month",
    groups: [],
    initialDateGroupsByGroupId: {},
    initialExpandedGroupId: null,
    initialNextItemOffsetByGroupId: {},
    nextOffset: null,
  },
  totalCount: 0,
};
