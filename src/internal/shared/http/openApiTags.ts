/**
 * API 文档（Swagger）的接口分组。各模块 Route 用这里的名称声明 tags，
 * 文档入口按同一顺序输出分组。
 */
export const openApiTags = {
  ledger: "账本",
  account: "账户",
  category: "分类",
  merchant: "商家",
  transaction: "记账",
  recurring: "定期记账",
  statistics: "统计",
  exchangeRate: "汇率",
  activity: "操作记录",
  user: "我的",
  apiToken: "API 令牌",
  auth: "登录",
} as const;
