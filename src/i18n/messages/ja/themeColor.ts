import type { LocaleMessages } from "../../localeMessagesType";

export const themeColor = {
  themeColorTokens: {
    jade: {
      label: "ジェイド",
    },
    aqua: {
      label: "アクア",
    },
    sky: {
      label: "スカイブルー",
    },
    indigo: {
      label: "インディゴ",
    },
    lavender: {
      label: "ラベンダー",
    },
    magenta: {
      label: "マゼンタ",
    },
    sakura: {
      label: "桜色",
    },
    rose: {
      label: "ローズ",
    },
    amber: {
      label: "アンバー",
    },
    lime: {
      label: "ライム",
    },
  },
} as const satisfies LocaleMessages["themeColor"];
