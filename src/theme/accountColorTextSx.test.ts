import { describe, expect, it } from "vitest";

import { accountColorTextSx } from "./accountColorTextSx";
import { themeColorTokens } from "./themeColorTokens";

describe("accountColorTextSx", () => {
  it("有个性色时加粗并使用 accountText", () => {
    expect(accountColorTextSx("sakura")).toEqual({
      color: themeColorTokens.sakura.accountText,
      fontWeight: 700,
    });
  });

  it("没有个性色时返回 null", () => {
    expect(accountColorTextSx(null)).toBeNull();
    expect(accountColorTextSx(undefined)).toBeNull();
  });
});
