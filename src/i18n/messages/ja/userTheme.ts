import type { LocaleMessages } from "../../localeMessagesType";

export const userTheme = {
  baseThemeTokens: {
    amberWarmth: {
      name: "琥珀の陽だまり",
    },
    lavenderDream: {
      name: "ラベンダーの夢",
    },
    emeraldMorning: {
      name: "翡翠の朝露",
    },
    sakuraStory: {
      name: "桜ものがたり",
    },
    deepSeaStarlight: {
      name: "深海の星明かり",
    },
    flameRed: {
      name: "燃えるような赤",
    },
  },
} as const satisfies LocaleMessages["userTheme"];
