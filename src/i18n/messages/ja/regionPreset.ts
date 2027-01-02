import type { LocaleMessages } from "../../localeMessagesType";

export const regionPreset = {
  label: "主にどこで暮らしていますか？",
  names: {
    jp: "日本",
    cn: "中国",
  },
  merchantGroup: "{region, select, jp {日本} other {中国}}でよく使うお店",
  merchantSelectedCount: "{selected} 件選択",
  sharedMerchants:
    "両方にあるお店は{region, select, jp {日本} other {中国}}でよく使うお店に入っています",
  accountGroup: "{region, select, jp {日本} other {中国}}でよく使う口座",
  accountSelectedCount: "{selected} 件選択",
  alsoIn: "こちらにも：{groups}",
} as const satisfies LocaleMessages["regionPreset"];
