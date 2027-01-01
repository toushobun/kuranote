export const ledgerTypes = {
  ledgerCurrencyOptions: {
    CNY: {
      label: "CNY 人民币",
    },
    JPY: {
      label: "JPY 日元",
    },
    USD: {
      label: "USD 美元",
    },
    EUR: {
      label: "EUR 欧元",
    },
    GBP: {
      label: "GBP 英镑",
    },
    KRW: {
      label: "KRW 韩元",
    },
    THB: {
      label: "THB 泰铢",
    },
  },
  ledgerRoleLabels: {
    admin: "管理员",
    member: "成员",
    owner: "所有者",
    viewer: "只读",
  },
  ledgerInviteRoleLabels: {
    admin: "管理员（Admin）",
    member: "用户（Member）",
    viewer: "只读（Viewer）",
  },
} as const;
