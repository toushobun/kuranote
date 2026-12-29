import type { LedgerSetupMerchantTagTemplate } from "./ledgerSetupTemplate";

export const ledgerSetupMerchantTags = [
  {
    key: "supermarket",
    name: "超市",
    icon: "supermarket",
    sortOrder: 0,
    defaultSelected: true,
  },
  {
    key: "convenience_store",
    name: "便利店",
    icon: "convenience-store",
    sortOrder: 1,
    defaultSelected: true,
  },
  {
    key: "restaurant",
    name: "餐饮",
    icon: "dining",
    sortOrder: 2,
    defaultSelected: true,
  },
  {
    key: "shopping",
    name: "购物订阅",
    icon: "shopping-bag",
    sortOrder: 3,
    defaultSelected: true,
  },
  {
    key: "department_store",
    name: "百货商场",
    icon: "department-store",
    sortOrder: 4,
    defaultSelected: false,
  },
  {
    key: "transport",
    name: "交通",
    icon: "train",
    sortOrder: 5,
    defaultSelected: false,
  },
  {
    key: "travel",
    name: "旅行住宿",
    icon: "hotel",
    sortOrder: 6,
    defaultSelected: false,
  },
  {
    key: "entertainment",
    name: "娱乐休闲",
    icon: "group-entertainment",
    sortOrder: 7,
    defaultSelected: false,
  },
  {
    key: "living_expenses",
    name: "生活缴费",
    icon: "bill",
    sortOrder: 8,
    defaultSelected: false,
  },
  {
    key: "public_service",
    name: "公共服务",
    icon: "tax",
    sortOrder: 9,
    defaultSelected: false,
  },
] as const satisfies readonly LedgerSetupMerchantTagTemplate[];
