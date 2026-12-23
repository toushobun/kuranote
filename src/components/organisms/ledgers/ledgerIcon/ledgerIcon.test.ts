import ChildCareRoundedIcon from "@mui/icons-material/ChildCareRounded";
import EditNoteRoundedIcon from "@mui/icons-material/EditNoteRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import LuggageRoundedIcon from "@mui/icons-material/LuggageRounded";
import { describe, expect, it } from "vitest";

import { getLedgerIcon } from "./ledgerIcon";

describe("getLedgerIcon", () => {
  it("名称含关键字时使用对应图标", () => {
    expect(getLedgerIcon("家庭账本", 3)).toBe(HomeRoundedIcon);
    expect(getLedgerIcon("育儿开销", 0)).toBe(ChildCareRoundedIcon);
    expect(getLedgerIcon("旅行账本", 0)).toBe(LuggageRoundedIcon);
  });

  it("没有关键字时按位置轮换", () => {
    expect(getLedgerIcon("工作", 0)).toBe(HomeRoundedIcon);
    expect(getLedgerIcon("工作", 3)).toBe(EditNoteRoundedIcon);
    expect(getLedgerIcon("工作", 5)).toBe(LuggageRoundedIcon);
  });
});
