export const ledgerPageMessages = {
  title: "账本管理",
  backToSettings: "返回设置",
  create: "新增账本",
  loading: "账本数据加载中",
} as const;

export const ledgerSettingsPageMessages = {
  saved: "账本设置已保存。",
  saveFailed: "账本设置保存失败",
  title: "账本设置",
  backToLedgers: "返回账本管理",
  loading: "账本设置加载中",
  current: "使用中",
  summary: (memberCount: number, currency: string) =>
    `成员 ${memberCount} 人 · ${currency}`,
  basicInfo: "基础信息",
  ledgerName: "账本名称",
  baseCurrency: "默认货币",
  features: "记账功能",
  specialStatus: "明细特殊状态",
  specialStatusDescription: "可标记待报销的支出",
  multiAccountPayment: "多账户付款",
  members: "成员",
  cancel: "取消",
  save: "保存",
  enable: "开启",
  disable: "关闭",
  /** 拨动记账功能开关后的确认弹窗。 */
  featureConfirm: {
    transactionItemSpecialStatusEnabled: {
      enable: {
        title: "开启明细特殊状态？",
        description: "成员记账时可标记待报销等状态。",
      },
      disable: {
        title: "关闭明细特殊状态？",
        description: "成员记账时不能再标记这些状态。",
      },
    },
    multiAccountPaymentEnabled: {
      enable: {
        title: "开启多账户付款？",
        description: "一笔支出可以用多个账户付款。",
      },
      disable: {
        title: "关闭多账户付款？",
        description: "一笔支出只能用一个账户付款。",
      },
    },
  },
} as const;

/** 账本基本信息字段（创建账本向导第 1 步）。 */
export const ledgerBasicInfoFieldMessages = {
  clearLedgerName: "清空账本名称",
  colorLabel: "我的个性色",
  currencyLabel: "默认货币",
  displayNameLabel: "我的显示名",
  ledgerNameLabel: "账本名称",
} as const;

/** 账本功能开关卡片（账本设置页与创建账本向导第 4 步共用）。 */
export const ledgerFeatureSettingMessages = {
  loadFailed: "功能设置加载失败，请稍后重试。",
  loading: "正在加载功能设置…",
  multiAccountPayment: {
    sectionTitle: "多账户付款",
    switchLabel: "启用多账户付款",
  },
  retry: "重试",
} as const;
