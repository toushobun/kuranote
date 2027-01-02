import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { recordMetaFixture } from "test/mocks/transactionRecordMeta";

import { ReceiptRecordMeta } from "./ReceiptRecordMeta";

afterEach(cleanup);

function rowsText() {
  return [...screen.getByLabelText("记录人与修改记录").children].map(
    (cell) => cell.textContent,
  );
}

describe("ReceiptRecordMeta", () => {
  it("多人账本写出记录人、修改人与日本时间", () => {
    render(<ReceiptRecordMeta meta={recordMetaFixture} />);
    expect(rowsText()).toEqual([
      "记录",
      "鄧淞文",
      "2026/10/29 12:20",
      "修改",
      "小布",
      "2026/12/25 09:12",
    ]);
  });

  it("保存后没再改过时只有记录一行，导入的写出来源", () => {
    render(
      <ReceiptRecordMeta
        meta={{
          ...recordMetaFixture,
          importSource: "suishouji",
          updated: null,
        }}
      />,
    );
    expect(rowsText()).toEqual([
      "记录",
      "鄧淞文",
      "2026/10/29 12:20（随手记导入）",
    ]);
  });

  it("单人账本不写名字", () => {
    render(
      <ReceiptRecordMeta
        meta={{
          ...recordMetaFixture,
          createdByName: null,
          updated: {
            at: "2026-12-25T00:12:00.000Z",
            byName: null,
            viaApiToken: false,
          },
        }}
      />,
    );
    expect(rowsText()).toEqual([
      "记录",
      "2026/10/29 12:20",
      "修改",
      "2026/12/25 09:12",
    ]);
  });

  it("AI 代记的在名字后加 AI 小标，自己修改的不加", () => {
    render(
      <ReceiptRecordMeta
        meta={{
          ...recordMetaFixture,
          createdViaApiToken: true,
          updated: {
            at: "2026-12-25T00:12:00.000Z",
            byName: "鄧淞文",
            viaApiToken: false,
          },
        }}
      />,
    );
    expect(rowsText()).toEqual([
      "记录",
      "鄧淞文AI",
      "2026/10/29 12:20",
      "修改",
      "鄧淞文",
      "2026/12/25 09:12",
    ]);
  });

  it("单人账本 AI 代记的小标跟在时间后", () => {
    render(
      <ReceiptRecordMeta
        meta={{
          ...recordMetaFixture,
          createdByName: null,
          createdViaApiToken: true,
          updated: {
            at: "2026-12-25T00:12:00.000Z",
            byName: null,
            viaApiToken: true,
          },
        }}
      />,
    );
    expect(rowsText()).toEqual([
      "记录",
      "2026/10/29 12:20AI",
      "修改",
      "2026/12/25 09:12AI",
    ]);
  });
});
