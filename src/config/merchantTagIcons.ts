import type { KuraItemIconName } from "./kuraItemIcons";

export const defaultMerchantTagIcon: KuraItemIconName = "tag-default";

export const merchantTagIconGroups = [
  { id: "retail", label: "零售" },
  { id: "food", label: "餐饮" },
  { id: "travel", label: "出行" },
  { id: "service", label: "生活服务" },
] as const;

export const merchantTagIconOptions = [
  {
    icon: "internet",
    groupId: "retail",
    keywords: ["网购", "网络"],
    label: "网购",
  },
  {
    icon: "bill",
    groupId: "service",
    keywords: ["缴费", "账单", "生活"],
    label: "生活缴费",
  },
  {
    icon: "supermarket",
    groupId: "retail",
    keywords: ["超市", "采购", "购物"],
    label: "超市",
  },
  {
    icon: "convenience-store",
    groupId: "retail",
    keywords: ["便利店", "商店"],
    label: "便利店",
  },
  {
    icon: "department-store",
    groupId: "retail",
    keywords: ["百货", "商场"],
    label: "百货店",
  },
  {
    icon: "parcel",
    groupId: "retail",
    keywords: ["电商", "网购", "包裹"],
    label: "电商",
  },
  {
    icon: "shopping-bag",
    groupId: "retail",
    keywords: ["购物", "零售", "订阅"],
    label: "购物",
  },
  {
    icon: "medicine",
    groupId: "retail",
    keywords: ["药妆", "药店", "医药"],
    label: "药妆店",
  },
  {
    icon: "shirt",
    groupId: "retail",
    keywords: ["服饰", "服装", "衣服"],
    label: "服饰",
  },
  {
    icon: "electronics-store",
    groupId: "retail",
    keywords: ["家电", "数码", "电器"],
    label: "家电数码",
  },
  {
    icon: "dining",
    groupId: "food",
    keywords: ["餐饮", "吃饭", "外卖"],
    label: "餐饮",
  },
  {
    icon: "coffee",
    groupId: "food",
    keywords: ["咖啡", "茶饮"],
    label: "咖啡茶饮",
  },
  {
    icon: "dessert",
    groupId: "food",
    keywords: ["烘焙", "甜品"],
    label: "烘焙甜品",
  },
  {
    icon: "airplane",
    groupId: "travel",
    keywords: ["旅行", "飞机", "出行"],
    label: "旅行",
  },
  {
    icon: "train",
    groupId: "travel",
    keywords: ["铁路", "电车", "交通"],
    label: "铁路交通",
  },
  {
    icon: "hotel",
    groupId: "travel",
    keywords: ["酒店", "住宿"],
    label: "酒店",
  },
  {
    icon: "telecom",
    groupId: "service",
    keywords: ["通讯", "网络", "订阅"],
    label: "通讯",
  },
  {
    icon: "home",
    groupId: "service",
    keywords: ["生活", "住房", "水电燃气"],
    label: "生活",
  },
  {
    icon: "movie",
    groupId: "service",
    keywords: ["订阅", "影音", "会员"],
    label: "订阅服务",
  },
  {
    icon: "group-entertainment",
    groupId: "service",
    keywords: ["娱乐", "休闲", "游乐园", "卡拉OK", "健身"],
    label: "娱乐休闲",
  },
  {
    icon: "electricity",
    groupId: "service",
    keywords: ["水电燃气", "电费", "燃气费"],
    label: "水电燃气",
  },
  {
    icon: "tax",
    groupId: "service",
    keywords: ["政府", "公共服务", "税费"],
    label: "政府公共服务",
  },
  {
    icon: "lighting",
    groupId: "service",
    keywords: ["电费", "能源"],
    label: "电力",
  },
  {
    icon: "tag-default",
    groupId: "service",
    keywords: ["默认", "分类", "其他"],
    label: "分类",
  },
] as const;

export const merchantTagIconValues: ReadonlySet<string> = new Set(
  merchantTagIconOptions.map((option) => option.icon),
);
