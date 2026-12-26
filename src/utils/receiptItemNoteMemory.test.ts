import { beforeEach, describe, expect, it } from "vitest";
import {
  readRememberedReceiptItemNote,
  rememberReceiptItemNotes,
} from "utils/receiptItemNoteMemory";

describe("receiptItemNoteMemory", () => {
  beforeEach(() => window.localStorage.clear());

  it("按商品原名记住改过的备注，假名写法不同也算同一个，账本之间分开", () => {
    rememberReceiptItemNotes("ledger-1", [
      { name: "7Pマーガリン入りレーズンバター", note: "葡萄干面包" },
    ]);
    expect(
      readRememberedReceiptItemNote(
        "ledger-1",
        "7Pマーカリン入りレーズンバター",
      ),
    ).toBe("葡萄干面包");
    expect(
      readRememberedReceiptItemNote(
        "ledger-2",
        "7Pマーガリン入りレーズンバター",
      ),
    ).toBeUndefined();
  });

  it("删掉的备注记为空，下次也不写", () => {
    rememberReceiptItemNotes("ledger-1", [{ name: "お茶", note: "" }]);
    expect(readRememberedReceiptItemNote("ledger-1", "お茶")).toBe("");
  });

  it("存坏了的数据当没记过", () => {
    window.localStorage.setItem("kuranote:receipt-item-notes:ledger-1", "{");
    expect(readRememberedReceiptItemNote("ledger-1", "お茶")).toBeUndefined();
  });
});
