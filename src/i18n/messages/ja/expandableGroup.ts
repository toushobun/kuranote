import type { LocaleMessages } from "../../localeMessagesType";

export const expandableGroup = {
  toggleLabel: "{name}を{expanded, select, true {閉じる} other {開く}}",
} as const satisfies LocaleMessages["expandableGroup"];
