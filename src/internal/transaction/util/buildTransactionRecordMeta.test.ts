import { describe, expect, it } from "vitest";

import type { TransactionRecordDbRow } from "internal/db-types";

import {
  buildTransactionRecordMeta,
  getRecordMetaUserIds,
} from "./buildTransactionRecordMeta";

const record: TransactionRecordDbRow = {
  created_at: "2026-10-29T03:20:00.000Z",
  created_by: "user-a",
  id: "record-1",
  ledger_rate: 1,
  merchant_id: null,
  note: null,
  record_currency: null,
  transaction_at: "2026-10-29T03:20:00.000Z",
  type: "normal",
  updated_at: "2026-12-25T00:12:00.000Z",
  updated_by: "user-b",
};
const users = [
  { display_color: null, display_name: "鄧淞文", id: "user-a" },
  { display_color: null, display_name: "小布", id: "user-b" },
];

describe("buildTransactionRecordMeta", () => {
  it("多人账本写出记录人与最后修改人", () => {
    expect(
      buildTransactionRecordMeta({
        importSource: null,
        record,
        showNames: true,
        users,
      }),
    ).toEqual({
      createdAt: record.created_at,
      createdByName: "鄧淞文",
      createdViaApiToken: false,
      importSource: null,
      updated: {
        at: "2026-12-25T00:12:00.000Z",
        byName: "小布",
        viaApiToken: false,
      },
    });
  });

  it("标出经 API 令牌（AI）记下与修改的", () => {
    expect(
      buildTransactionRecordMeta({
        importSource: null,
        record: {
          ...record,
          created_via_api_token: true,
          updated_via_api_token: true,
        },
        showNames: true,
        users,
      }),
    ).toMatchObject({
      createdViaApiToken: true,
      updated: { viaApiToken: true },
    });
  });

  it("单人账本不写名字", () => {
    expect(
      buildTransactionRecordMeta({
        importSource: null,
        record,
        showNames: false,
        users,
      }),
    ).toMatchObject({
      createdByName: null,
      updated: { at: "2026-12-25T00:12:00.000Z", byName: null },
    });
  });

  it("保存后没再改过时不显示修改", () => {
    expect(
      buildTransactionRecordMeta({
        importSource: "suishouji",
        record: { ...record, updated_at: record.created_at },
        showNames: true,
        users,
      }),
    ).toMatchObject({ importSource: "suishouji", updated: null });
  });

  it("找不到成员资料时不写名字", () => {
    expect(
      buildTransactionRecordMeta({
        importSource: null,
        record,
        showNames: true,
        users: [],
      }),
    ).toMatchObject({
      createdByName: null,
      updated: { byName: null },
    });
  });
});

describe("getRecordMetaUserIds", () => {
  it("合并记录人与修改人并去掉空值", () => {
    expect(getRecordMetaUserIds(record)).toEqual(["user-a", "user-b"]);
    expect(
      getRecordMetaUserIds({
        ...record,
        created_by: null,
        updated_by: "user-a",
      }),
    ).toEqual(["user-a"]);
  });
});
