import { translate } from "i18n/translate";
import type { LedgerSetupMerchantTagTemplate } from "./ledgerSetupTemplate";

export const ledgerSetupMerchantTags = [
  {
    key: "supermarket",
    get name() {
      return translate("ledgerSetup.template.merchantTags.supermarket");
    },
    icon: "supermarket",
    sortOrder: 0,
    defaultSelected: true,
  },
  {
    key: "convenience_store",
    get name() {
      return translate("ledgerSetup.template.merchantTags.convenience_store");
    },
    icon: "convenience-store",
    sortOrder: 1,
    defaultSelected: true,
  },
  {
    key: "restaurant",
    get name() {
      return translate("ledgerSetup.template.merchantTags.restaurant");
    },
    icon: "dining",
    sortOrder: 2,
    defaultSelected: true,
  },
  {
    key: "shopping",
    get name() {
      return translate("ledgerSetup.template.merchantTags.shopping");
    },
    icon: "shopping-bag",
    sortOrder: 3,
    defaultSelected: true,
  },
  {
    key: "department_store",
    get name() {
      return translate("ledgerSetup.template.merchantTags.department_store");
    },
    icon: "department-store",
    sortOrder: 4,
    defaultSelected: false,
  },
  {
    key: "transport",
    get name() {
      return translate("ledgerSetup.template.merchantTags.transport");
    },
    icon: "train",
    sortOrder: 5,
    defaultSelected: false,
  },
  {
    key: "travel",
    get name() {
      return translate("ledgerSetup.template.merchantTags.travel");
    },
    icon: "hotel",
    sortOrder: 6,
    defaultSelected: false,
  },
  {
    key: "entertainment",
    get name() {
      return translate("ledgerSetup.template.merchantTags.entertainment");
    },
    icon: "group-entertainment",
    sortOrder: 7,
    defaultSelected: false,
  },
  {
    key: "living_expenses",
    get name() {
      return translate("ledgerSetup.template.merchantTags.living_expenses");
    },
    icon: "bill",
    sortOrder: 8,
    defaultSelected: false,
  },
  {
    key: "public_service",
    get name() {
      return translate("ledgerSetup.template.merchantTags.public_service");
    },
    icon: "tax",
    sortOrder: 9,
    defaultSelected: false,
  },
] as const satisfies readonly LedgerSetupMerchantTagTemplate[];
