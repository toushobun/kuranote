import { themeColorTokens, type ThemeColorKey } from "theme/themeColorTokens";

/**
 * 账户名 / 持有人名按成员个性色显示的文字样式（加粗 + accountText）。
 * 明细列表行、选账户抽屉与小票上的已选账户共用；没有个性色时返回 null，由调用方用各自的默认色。
 */
export function accountColorTextSx(colorKey: ThemeColorKey | null | undefined) {
  return colorKey
    ? { color: themeColorTokens[colorKey].accountText, fontWeight: 700 }
    : null;
}
