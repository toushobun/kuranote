import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerTypes = {
  ledgerCurrencyOptions: {
    CNY: {
      label: "CNY Chinese yuan",
    },
    JPY: {
      label: "JPY Japanese yen",
    },
    USD: {
      label: "USD US dollar",
    },
    EUR: {
      label: "EUR Euro",
    },
    GBP: {
      label: "GBP British pound",
    },
    KRW: {
      label: "KRW Korean won",
    },
    THB: {
      label: "THB Thai baht",
    },
  },
  ledgerRoleLabels: {
    admin: "Admin",
    member: "Member",
    owner: "Owner",
    viewer: "Viewer",
  },
  ledgerInviteRoleLabels: {
    admin: "Admin",
    member: "Member",
    viewer: "Viewer",
  },
} as const satisfies LocaleMessages["ledgerTypes"];
