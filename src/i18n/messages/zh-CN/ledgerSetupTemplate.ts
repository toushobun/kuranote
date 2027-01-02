/** 创建账本向导的默认商家标签名与现金账户名（按 key）。 */
export const ledgerSetupTemplate = {
  merchantTags: {
    supermarket: "超市",
    convenience_store: "便利店",
    restaurant: "餐饮",
    shopping: "购物订阅",
    department_store: "百货商场",
    transport: "交通",
    travel: "旅行住宿",
    entertainment: "娱乐休闲",
    living_expenses: "生活缴费",
    public_service: "公共服务",
  },
  cashAccount: {
    jp: "日元现金",
    cn: "人民币现金",
  },
} as const;
