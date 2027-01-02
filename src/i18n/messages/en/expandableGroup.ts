import type { LocaleMessages } from "../../localeMessagesType";

export const expandableGroup = {
  toggleLabel: "{expanded, select, true {Collapse} other {Expand}} {name}",
} as const satisfies LocaleMessages["expandableGroup"];
