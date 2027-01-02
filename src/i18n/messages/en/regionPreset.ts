import type { LocaleMessages } from "../../localeMessagesType";

export const regionPreset = {
  label: "Where do you mainly live?",
  names: {
    jp: "Japan",
    cn: "China",
  },
  merchantGroup:
    "Common merchants in {region, select, jp {Japan} other {China}}",
  merchantSelectedCount: "{selected} selected",
  sharedMerchants:
    "Merchants found in both are listed under common merchants in {region, select, jp {Japan} other {China}}",
  accountGroup: "Common accounts in {region, select, jp {Japan} other {China}}",
  accountSelectedCount: "{selected} selected",
  alsoIn: "Also in: {groups}",
} as const satisfies LocaleMessages["regionPreset"];
