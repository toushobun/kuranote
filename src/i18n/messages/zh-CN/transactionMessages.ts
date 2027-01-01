export const transactionMessages = {
  transactionFormValidation: {
    accountRequired: "请选择账户。",
    amountInvalid: "请输入有效金额。",
    categoryRequired: "请选择一个小分类。",
  },
  transactionAmount: {
    netAmount: "净额",
    originalAmount: "原金额",
  },
  transactionCategorySummary: {
    more: "等",
  },
  transactionSharedPayment: {
    groupSummary: "含多账户记录 {count} 笔 · 整笔 {recordTotal}",
    multipleAccounts: "{firstAccountName} 等 {accountCount} 个账户",
    recordTotal: "多账户 · 整笔 {recordTotal}",
  },
  transactionEditRestriction: {
    archivedAccount: "该交易引用的账户已被删除，请先恢复该账户后再编辑。",
    linked: "该交易已关联报销或退款，不能编辑。",
    pageTitle: "记账详情",
    permission: "这条记录由其他成员创建，你只能查看。",
    title: "该交易不能编辑",
  },
  transactionListPageError: {
    initialLoadFailed: "明细读取失败，请稍后重新读取。",
  },
  transactionSearchPageError: {
    initialLoadFailed: "搜索结果读取失败，请稍后重新读取。",
  },
  transactionPaymentFields: {
    reconciliation:
      "{balanced, select, true {✓ } other {}}{income, select, true {收款} other {付款}}合计 {paymentTotal} {balanced, select, true {=} other {/}} 明细合计 {itemTotal}",
    addPayment: "{income, select, true {添加收款账户} other {添加付款账户}}",
    categoryTypeRestricted: "多个账户时，收入和支出不能混在一起。",
    difference: "差额 {difference}",
    removePayment: "删除{income, select, true {收款} other {付款}}账户 {index}",
  },
  transactionLinkPicker: {
    loading: "关联候选读取中…",
    refundLoadFailed: "支出明细加载失败，请稍后重试。",
    reimbursementLoadFailed: "报销候选支出加载失败，请稍后重试。",
    retry: "重试",
  },
} as const;
