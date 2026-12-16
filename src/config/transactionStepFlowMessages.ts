import { merchantRecentTransactionLimit } from "@/constants/recentUsage";

export const flowMessages = {
  creationClose: "关闭",
  merchantCreated: (name: string) => `已新增商家「${name}」并选中`,
  accountCreated: (name: string) => `已新增账户「${name}」并选中`,
  categoryCreated: (name: string) => `已新增分类「${name}」并选中`,
  title: "从商家记账",
  transferTitle: "账户周转",
  switchMethod: "切换方式",
  methodTitle: "切换记账方式",
  close: "关闭记账",
  closeDrawer: "关闭方式选择",
  methods: [
    { id: "merchant", label: "从商家记账" },
    { id: "transfer", label: "账户周转" },
    { id: "template", label: "从模板记账", disabled: true },
    { id: "photo", label: "从拍照记账", disabled: true },
    { id: "scheduled", label: "定时记账", disabled: true },
  ],
  soon: "即将推出",
  search: "搜索商家",
  frequent: "常用商家",
  frequentShort: "常用",
  otherMerchants: "其他",
  merchantSearchMatch: {
    formal: (text: string) => `正式名：${text}`,
    alias: (text: string) => `别名：${text}`,
    note: (text: string) => `备注：${text}`,
  },
  searchResultCount: (count: number) => `搜索结果 · ${count} 家`,
  notFound: (keyword: string) => `没有找到“${keyword}”`,
  addSearch: (keyword: string) => `新增商家“${keyword}”`,
  noMerchants: "还没有商家",
  merchantHint: "先添加常去的商家，记账时点一下就能选",
  presets: "从预设添加",
  addMerchant: "新增商家",
  loadingItems: "正在按习惯准备明细…",
  loadingPayments: "正在读取常用账户…",
  accounts: "收支账户",
  holder: (names: string[]) => `持有人：${names.join("、") || "未指定"}`,
  recommended: "推荐账户",
  recommendationHint: `按这家商家最近 ${merchantRecentTransactionLimit} 笔记录`,
  otherAccounts: "其他账户",
  allAccounts: "全部账户",
  noAccounts: "还没有收支账户",
  accountHint: "添加一个账户，记录这笔钱从哪里出、到哪里去",
  addAccount: "新增账户",
  addItem: "添加明细",
  automaticNotice: "已按照你的习惯自动添加部分内容",
  total: "合计",
  // 合计下方的小字，各项之间用「 · 」分隔。
  totalBreakdown: {
    expense: "支出",
    income: "收入",
    refunded: "已退款",
    reimbursed: "已报销",
    offset: "抵消支出",
    surplus: "倒赚",
    refund: "退款",
    reimbursement: "报销",
  },
  receiptCrossCurrencyExpense: (
    kind: "refund" | "reimbursement",
    incomeAmount: string,
    targetAmount: string,
  ) =>
    `已${kind === "refund" ? "退款" : "报销"} ${incomeAmount}（折 ${targetAmount}）`,
  receiptCrossCurrencyOffset: (targetAmount: string, incomeAmount?: string) =>
    `抵消原支出 ${targetAmount}${incomeAmount ? `（折 ${incomeAmount}）` : ""}`,
  receiptCrossCurrencyRate: (
    date: string,
    base: string,
    rate: string,
    quote: string,
  ) => `按 ${date} 汇率 1 ${base} = ${rate} ${quote}`,
  receiptOffset: (amount: string) => `抵消原支出 ${amount}`,
  receiptSettled: "原支出已抵完",
  amountTitle: (category: string) => `${category} 的金额`,
  missingCategory: "未选择分类",
  pendingAmount: "待输入",
  selectOriginalExpense: "选择原支出",
  selectOriginalExpenseAria: (
    kind: "refund" | "reimbursement",
    index: number,
  ) => `第${index}条${kind === "refund" ? "退款" : "报销"}明细：选择原支出`,
  originalExpenseNotSelected: "还没选原支出",
  missingOriginalExpense: (kind: "refund" | "reimbursement") =>
    kind === "refund" ? "请为退款明细选择原支出" : "请为报销明细选择原支出",
  lastAmount: (amount: string) => `上次 ${amount}`,
  quickAmounts: "快捷金额",
  confirmAmount: "确定",
  editItem: (index: number) => `编辑明细 ${index}`,
  editAmount: (index: number, amount: string) =>
    `修改明细 ${index} 金额：${amount}`,
  removeItem: (index: number) => `删除明细 ${index}`,
  chooseAccount: "选择收支账户",
  // 只读小票里不在可选账户中的付款账户（已归档）。
  archivedAccount: "已归档账户",
  changePaymentAccount: (index: number, income: boolean) =>
    `更换${income ? "收款" : "支付"}账户 ${index}`,
  editPaymentAmount: (index: number, amount: string, income: boolean) =>
    `修改${income ? "收款" : "支付"}账户 ${index} 金额：${amount}`,
  removePayment: (index: number, income: boolean) =>
    `删除${income ? "收款" : "支付"}账户 ${index}`,
  merchant: "商家",
  merchantPickerTitle: "选择商家",
  note: "备注",
  time: "时间",
  addNote: "添加备注",
  payment: (income: boolean) => (income ? "收款" : "支付"),
  editReceiptRow: (label: string, value: string) => `修改${label}：${value}`,
  noteLimit: 2000,
  noteCount: (count: number) => `${count} / 2000`,
  save: "保存记账",
  saveEdit: "保存修改",
  editTitle: "编辑记账",
  delete: "删除",
  selectMerchant: "请选择商家",
  selectAccount: (income: boolean) =>
    income ? "请添加收款账户" : "请添加付款账户",
  missingItems: "请添加明细",
  invalidItems: "请完善明细分类和金额",
  missingAmounts: (count: number) =>
    `还有 ${count} 条明细没填金额，点一下去填写`,
  excessDecimals: (count: number) =>
    `${count} 条明细金额的小数位超出当前币种，点一下重新输入`,
  excessDecimalsHint: "新币种不支持这么多位小数，请重新输入",
  unbalanced: (income: boolean) =>
    income ? "收款账户未对上，点一下去调整" : "付款账户未对上，点一下去调整",
  checkAccount: "请完善收支账户，点一下去填写",
  invalidTime: "请选择有效时间",

  cancel: "取消",
  switch: "切换",
} as const;

/** 汇率表采用的实际日期，仅显示月/日。 */
const formatTransferRateDate = (date: string) => {
  const [, month, day] = date.split("-");
  return [Number(month), Number(day)].join("/");
};

/** 账户周转小票（#1050）。 */
export const transferReceiptMessages = {
  source: "转出",
  target: "转入",
  selectAccount: "选择账户",
  accountTitle: (side: string) => `${side}账户`,
  changeAccount: (side: string, name: string) => `更换${side}账户：${name}`,
  amount: "转账金额",
  fee: "手续费",
  addFee: "＋ 添加手续费",
  feeTitle: (currency: string) => `手续费（${currency}）`,
  feeDetails: (accountName: string) =>
    `从 ${accountName} 扣 · 计入「手续费」支出`,
  removeFee: "删除手续费",
  feeInvalid: "手续费金额无效，请按转出账户币种重新输入",
  feeTotalDebit: (accountName: string, amount: string) =>
    `${accountName} 共扣 ${amount}`,
  feeTotalCredit: (accountName: string, amount: string, currency?: string) =>
    `${accountName} 到账 ${amount}${currency ? ` ${currency}` : ""}`,
  listFee: (amount: string) => `手续费 ${amount}`,
  sourceAmount: "转出金额",
  targetAmount: "到账金额",
  sourceAmountTitle: (currency: string) => `转出金额（${currency}）`,
  targetAmountTitle: (currency: string) => `到账金额（${currency}）`,
  exchangeRate: (base: string, quote: string, rate: string) =>
    `汇率 1 ${base} ≈ ${rate} ${quote}（按两边金额算出）`,
  prefilledExchangeRate: (
    base: string,
    quote: string,
    rate: string,
    date: string,
  ) =>
    `按当天汇率 1 ${base} = ${rate} ${quote}（${formatTransferRateDate(date)}）`,
  actualExchangeRate: (base: string, quote: string, rate: string) =>
    `实际汇率 1 ${base} ≈ ${rate} ${quote}`,
  dailyExchangeRate: (
    base: string,
    quote: string,
    rate: string,
    date: string,
  ) =>
    `当天汇率 1 ${base} = ${rate} ${quote}（${formatTransferRateDate(date)}）`,
  arrivalDifference: (
    more: boolean,
    targetAmount: string,
    targetCurrency: string,
    sourceAmount: string,
    sourceCurrency: string,
    percent: string,
  ) =>
    `比按当天汇率${more ? "多到账 " : "少到账 "}${targetAmount} ${targetCurrency}（约 ${sourceAmount} ${sourceCurrency}・${percent}%）`,
  restoreDailyRate: "恢复按当天汇率",
  save: "保存转账",
  missingSource: "请选择转出账户",
  missingTarget: "请选择转入账户",
  missingAmount: "请输入转账金额",
  invalidAmount: "转账金额无效，点一下重新输入",
  missingSourceAmount: "请输入转出金额",
  invalidSourceAmount: "转出金额无效，点一下重新输入",
  missingTargetAmount: "请输入到账金额",
  invalidTargetAmount: "到账金额无效，点一下重新输入",
} as const;

/** 明细抽屉（含独立的退款 / 报销类型）。 */
export const pickerSearchMessages = {
  clearSearch: "清空搜索",
} as const;

export const transactionItemPickerMessages = {
  addTitle: "添加明细",
  editTitle: "编辑明细",
  close: "关闭",
  typeLabel: (label: string) => `明细类型${label}`,
  typeTitle: "明细类型",
  typeOptions: [
    { id: "expense", label: "支出" },
    { id: "income", label: "收入" },
    { id: "refund", label: "退款" },
    { id: "reimbursement", label: "报销" },
  ] as const,
  linkedHint: "退款 / 报销先抵消原支出，超出的部分算作收入。",
  searchCategory: "搜索小分类",
  missingCategories: "请先新增分类。",
  noMatchingCategory: "没有匹配的小分类",
  cancel: "取消",
  remove: "删除明细",
  confirm: "确定",
  saveEdit: "保存修改",
} as const;

/** 退款 / 报销的原支出候选列表与金额输入。 */
export const transactionLinkCandidateMessages = {
  onReceipt: (amount: string) => `已在小票上 · ${amount}`,
  unassignedMerchant: "未指定商家",
  searchPlaceholder: "搜索原支出（全部商家）",
  searchAria: "搜索原支出",
  noSearchResults: "没有找到可关联的支出。",
  settledGroup: (count: number) => `已结清的支出（${count} 笔）`,
  settledTitle: "已结清",
  partialGroup: "部分结清",
  monthAll: "全部月份",
  monthConfirm: "确定",
  monthLabel: (year: number, month: number) => `${year}年${month}月`,
  monthPrevious: "上个月",
  monthNext: "下个月",
  monthSelect: "选择月份",
  monthClearSearch: "搜索全部月份",
  monthEmpty: "这个月没有可关联的支出，换个月份或直接搜索",
  lockedGroup: "已在小票上",
  sourceGroup: "这笔记录",
  historyGroup: (kind: "refund" | "reimbursement") =>
    kind === "refund" ? "常退商家支出" : "常报销商家支出",
  sameMerchantGroup: (merchant: string) => `${merchant}的支出`,
  otherGroup: (kind: "refund" | "reimbursement") =>
    kind === "refund" ? "其他支出" : "其他待报销",
  groupCount: (count: number) => String(count),
  groupAriaLabel: (title: string, count: number) => `${title}（${count} 笔）`,
  expand: "展开",
  collapse: "收起",
  noCandidates: "没有可关联的原支出，试试搜索。",
  retry: "加载失败，点击重试",
  refundAmount: "退款金额",
  reimbursementAmount: "报销金额",
  exchangeRateMissing: "暂无汇率，无法关联不同币种的原支出",
  exchangeRateFailed: "汇率读取失败，请重试",
  retryExchangeRate: "重试",
  exchangeRateLoading: "正在读取当天汇率…",
  crossCurrencyRate: (
    date: string,
    base: string,
    rate: string,
    quote: string,
  ) => `按 ${date} 汇率 1 ${base} = ${rate} ${quote}`,
  crossCurrencyConverted: (amount: string, rate: string) =>
    `折 ${amount}（${rate}）`,
  crossCurrencySurplus: (amount: string) =>
    `原支出已抵完，多出的 ${amount} 算作收入`,

  selectFirst: (kind: "refund" | "reimbursement") =>
    kind === "refund" ? "先选择要退款的支出" : "先选择要报销的支出",
  remaining: (kind: "refund" | "reimbursement", amount: string) =>
    `剩余未${kind === "refund" ? "退" : "报"} ${amount}`,
  settledHint: (kind: "refund" | "reimbursement") =>
    kind === "refund"
      ? "这笔已结清，后续退款仍先抵原支出剩余部分，超出的部分再算作收入"
      : "这笔已结清，后续报销仍先抵原支出剩余部分，超出的部分再算作收入",
  remainingWithSurplus: (
    kind: "refund" | "reimbursement",
    remaining: string,
    surplus: string,
  ) =>
    `剩余未${kind === "refund" ? "退" : "报"} ${remaining}，超出的 ${surplus} 算作收入`,
  settledLabel: (_hasRefund: boolean, _hasReimbursement: boolean) => "已结清",
  unselectedAmount: "—",
  selectCandidate: (kind: "refund" | "reimbursement", name: string) =>
    `选择${kind === "refund" ? "退款" : "报销"}明细 ${name}`,
  offsetLabel: (kind: "refund" | "reimbursement", amount: string) =>
    `${kind === "refund" ? "已退" : "已报"} ${amount}`,
} as const;

export const linkedTransactionSyncMessages = {
  retarget: (kind: "refund" | "reimbursement", before: string, after: string) =>
    `${kind === "refund" ? "退款" : "报销"}原支出：${before} → ${after}`,
  fallbackTarget: "新选原支出",
  surplusChange: (before: string, after: string) => `倒赚 ${before} → ${after}`,
  retargetDetails:
    "同步修改后会按时间顺序重新计算旧支出与新支出的抵消额和结清状态。超出部分计入对应的退款或报销收入。取消不会保存任何修改。",
};

export const offsetEntryMessages = {
  refund: "记录退款",
  reimbursement: "记录报销到账",
  manualSettle: "手动结清",
  manuallySettled: "已手动结清",
  cancelManualSettle: "取消结清",
  remainingToSettle: (amount: string) => `还剩 ${amount} 没退完`,
  manualSettlementFailed: "结清操作失败",
  manualSettling: "结清中…",
  cancelingManualSettle: "取消中…",
};

export const pickerDrawerMessages = {
  settings: "设置",
  columns: "每行显示",
  columnLabel: (columns: number) => `${columns} 个`,
} as const;
