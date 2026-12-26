import { describe, expect, it } from "vitest";

import { translateReceiptItemName } from "./translateReceiptItemName";

describe("translateReceiptItemName（#1464）", () => {
  it.each([
    ["牛乳", "牛奶"],
    ["国産豚バラ切り落とし", "国产猪五花边角切片"],
    ["ｷｬﾍﾞﾂ", "卷心菜"],
    ["春菊(きくな)", "茼蒿"],
    ["トマト 3個入", "番茄 3个装"],
    ["アサヒスーパードライ", "朝日超爽"],
    ["鶏もも肉", "鸡腿肉"],
    ["わさびなし", "芥末无"],
  ])("%s → %s", (name, expected) => {
    expect(translateReceiptItemName(name)).toBe(expected);
  });

  it("两个假名以内的词只在词界处替换", () => {
    // 「いか」「たい」不是独立的词时不替换。
    expect(translateReceiptItemName("たいやき")).toBe("鲷鱼烧");
    expect(translateReceiptItemName("ごはん")).toBe("米饭");
    expect(translateReceiptItemName("ちくわいか")).toBe("竹轮鱿鱼");
    expect(translateReceiptItemName("みたいな")).toBe("みたいな");
  });

  it("查不到的部分保留原文", () => {
    expect(translateReceiptItemName("国産ナントカ")).toBe("国产ナントカ");
    expect(translateReceiptItemName("ABC-123")).toBe("ABC-123");
  });
});
