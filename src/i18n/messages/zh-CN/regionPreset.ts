export const regionPreset = {
  label: "你主要在哪里生活？",
  names: {
    jp: "日本",
    cn: "中国",
  },
  merchantGroup: "{region, select, jp {日本} other {中国}}常用商家",
  merchantSelectedCount: "已选 {selected} 家",
  sharedMerchants:
    "两地共有的商家已列在{region, select, jp {日本} other {中国}}常用商家中",
  accountGroup: "{region, select, jp {日本} other {中国}}常用账户",
  accountSelectedCount: "已选 {selected} 个",
  alsoIn: "也在：{groups}",
} as const;
