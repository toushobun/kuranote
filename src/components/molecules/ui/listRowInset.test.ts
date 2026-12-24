import { createTheme } from "@mui/material/styles";
import { describe, expect, it } from "vitest";

import {
  dataItemCardPaddingPx,
  listRowInsetPaddingSx,
  listRowInsetSx,
} from "./listRowInset";

describe("listRowInset", () => {
  it("按手机 / 电脑宽度设置行内容的左右缩进", () => {
    const theme = createTheme();
    expect(
      listRowInsetSx({ xs: 48, sm: 54 }, { xs: 12, sm: 14 })(theme),
    ).toEqual({
      "--managed-row-pl": "48px",
      "--managed-row-pr": "12px",
      [theme.breakpoints.up("sm")]: {
        "--managed-row-pl": "54px",
        "--managed-row-pr": "14px",
      },
    });
  });

  it("卡片内边距换算成 px，其他内容按同样的缩进对齐", () => {
    expect(dataItemCardPaddingPx).toEqual({ xs: 12, sm: 14 });
    expect(listRowInsetPaddingSx).toEqual({
      pl: "var(--managed-row-pl, 0px)",
      pr: "var(--managed-row-pr, 0px)",
    });
  });
});
