import { beforeEach, describe, expect, it, vi } from "vitest";

import type { EmbeddedWorksheetPhoto } from "internal/dataImport";
import { makeIncomeExpenseUnit, makeTransferUnit } from "test/mocks/dataImport";

import { buildImportJobUpload } from "./importJobUpload";

vi.mock("internal/dataImport", async (importOriginal) => ({
  ...(await importOriginal<typeof import("internal/dataImport")>()),
  // 每块最多 10 字节，方便确认分块。
  importJobPhotoChunkMaxBytes: 10,
}));

function photo(rowNumber: number): EmbeddedWorksheetPhoto {
  return {
    bytes: new Uint8Array([0xff, 0xd8]),
    columnName: "照片1",
    mimeType: "image/jpeg",
    rowNumber,
  };
}

/** 大图 4 字节、缩略图 2 字节。 */
const compress = vi.fn(async () => ({
  full: { blob: new Blob(["FULL"]), height: 80, width: 60 },
  thumbnail: { blob: new Blob(["th"]), height: 32, width: 24 },
}));

beforeEach(() => {
  compress.mockClear();
});

describe("buildImportJobUpload", () => {
  it("压缩照片并按块拼接，同一张照片的大图与缩略图放在同一块", async () => {
    const onPhotoPrepared = vi.fn();
    const { payload, photoChunks } = await buildImportJobUpload({
      compress,
      holderMapping: { 小明: { kind: "none" } },
      onPhotoPrepared,
      photosByRow: new Map([[2, [photo(2), photo(2)]]]),
      units: [makeIncomeExpenseUnit(), makeTransferUnit({ rowNumber: 3 })],
    });

    expect(photoChunks).toHaveLength(2);
    expect(await photoChunks[0].text()).toBe("FULLth");
    expect(payload.units[0].photos).toEqual([
      { chunk: 0, full: [0, 4], height: 80, thumbnail: [4, 2], width: 60 },
      { chunk: 1, full: [0, 4], height: 80, thumbnail: [4, 2], width: 60 },
    ]);
    expect(payload.units[1]).toEqual({
      photoFailed: false,
      photos: [],
      rowOrigins: null,
      unit: makeTransferUnit({ rowNumber: 3 }),
    });
    expect(payload.holderMapping).toEqual({ 小明: { kind: "none" } });
    expect(payload.timeZoneOffsetMinutes).toBe(new Date().getTimezoneOffset());
    expect(onPhotoPrepared).toHaveBeenCalledTimes(2);
  });

  it("有一张照片压缩失败时这一笔标记为照片失败，不带任何照片", async () => {
    compress
      .mockImplementationOnce(compress.getMockImplementation()!)
      .mockRejectedValueOnce(new Error("decode"));

    const { payload } = await buildImportJobUpload({
      compress,
      holderMapping: {},
      photosByRow: new Map([[2, [photo(2), photo(2)]]]),
      units: [makeIncomeExpenseUnit()],
    });

    expect(payload.units[0]).toMatchObject({ photoFailed: true, photos: [] });
  });

  it("随手记把行号换算成原文件的表名与行号", async () => {
    const { payload, photoChunks } = await buildImportJobUpload({
      compress,
      holderMapping: {},
      photosByRow: new Map(),
      rowOrigin: (_sheet, rowNumber) =>
        rowNumber === 2 ? { rowNumber: 7, sheetLabel: "支出" } : undefined,
      units: [makeIncomeExpenseUnit(), makeTransferUnit({ rowNumber: 3 })],
    });

    expect(payload.units.map((entry) => entry.rowOrigins)).toEqual([
      [{ rowNumber: 7, sheetLabel: "支出" }],
      null,
    ]);
    expect(photoChunks).toEqual([]);
    expect(compress).not.toHaveBeenCalled();
  });
});
