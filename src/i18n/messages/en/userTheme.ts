import type { LocaleMessages } from "../../localeMessagesType";

export const userTheme = {
  baseThemeTokens: {
    amberWarmth: {
      name: "Amber Warmth",
    },
    lavenderDream: {
      name: "Lavender Dream",
    },
    emeraldMorning: {
      name: "Emerald Morning",
    },
    sakuraStory: {
      name: "Sakura Story",
    },
    deepSeaStarlight: {
      name: "Deep Sea Starlight",
    },
    flameRed: {
      name: "Flame Red",
    },
  },
} as const satisfies LocaleMessages["userTheme"];
