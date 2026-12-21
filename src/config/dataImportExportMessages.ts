import { accountTypeOptions } from "internal/account";
import type { ImportJobUndoSummary } from "internal/dataImport";

const accountTypeLabelsText = accountTypeOptions
  .map((option) => option.label)
  .join("、");

export const dataImportExportPageMessages = {
  title: "数据导入导出",
  backToSettings: "返回设置",
  subtitle: "导入历史记录，或导出备份",
} as const;

export const dataImportExportEntryMessages = {
  import: {
    title: "数据导入",
    description: "从 Excel 文件导入记录和小票照片",
  },
  suishouji: {
    title: "从随手记导入",
    description: "导入随手记导出的 Excel，自动识别商家",
  },
  export: {
    title: "数据导出",
    description: "把当前账本导出为 Excel 文件备份",
  },
  history: {
    title: "导入记录",
    description: "查看最近 30 天的导入结果，或撤回",
  },
} as const;

export const dataExportPageMessages = {
  title: "数据导出",
  subtitle: "把记录下载为 Excel 文件",
  scopeTitle: "导出范围",
  dateRange: "日期区间",
  dateSummary: (start: string, end: string) =>
    start || end ? `${start || "不限"} – ${end || "不限"}` : "全部日期",
  startDate: "开始日期",
  endDate: "结束日期",
  invalidDateRange: "结束日期不能早于开始日期",
  fallbackLedgerName: "账本",
  recordTypesTitle: "记录类型",
  recordTypes: {
    normal: "收支",
    transfer: "转账",
    balance_adjustment: "余额变更",
  },
  scope: "导出的文件可以直接用来导入。",
  button: "导出 Excel",
  includePhotos: "导出照片",
  photoSizeHint: "包含照片的文件较大，导出需要更久。",
  photoProgress: (done: number, total: number) =>
    `正在准备照片 ${done}/${total}`,
  success: (fileName: string) => `已开始下载 ${fileName}`,
  failureTitle: "导出失败",
  loading: "导出页面加载中",
} as const;

export const dataTransferBackMessages = {
  backToEntry: "返回数据导入导出",
  backToHistory: "返回导入记录",
} as const;

export const dataImportPageMessages = {
  title: "数据导入",
  subtitle: "从 Excel 文件导入记录",
  loading: "导入页面加载中",
} as const;

export const dataImportFormatDescriptionMessages = {
  title: "查看文件格式要求",
  fileTypeHint: "表名需为「收支」「转账」或「余额变更」。",
  unknownColumnHint: "列名要和下方列表完全一致，多出的列会报错。",
  holderColumnHint:
    "每个账户只能填写 0 个（留空）或 1 个持有人姓名；多账户的持有人按分号位置对应，可整格或部分位置留空。",
  merchantColumnHint: "「商家」可以留空，留空的记录导入为「无商家」。",
  recorderColumnHint:
    "「记账人」列不会被读取，导入的记账人统一为当前登录账号。",
  billRefHint:
    "「账单关联」列相同的多行中，除第一次出现的行外，日期、账户、账户持有人、账户币种、账户类型、付款金额、商家、商家分类、备注需填写「-」以继承首次出现那行的值（也可以原样复述该行内容）；同一非空账单关联的收入和支出明细合并为一笔记录，账单关联为空的行各自独立。",
  accountTypeColumnHint: `「账户类型」列（转账表为「转出账户类型」「转入账户类型」）必填，账单关联后续行可填「-」继承首行，可填写：${accountTypeLabelsText}。导入时按账户名称、持有人、币种和账户类型匹配已有账户（账户名称不区分大小写），匹配不到时按填写的类型新建账户。`,
  splitPaymentHint:
    "多账户仅支持全为支出的明细且币种相同。账户、账户持有人、账户类型、付款金额用中文或英文分号按位置对应，个数一致，首尾空格会去掉；付款金额非负（允许 0）、合计等于支出合计，账户不能重复。账户币种只写一个。例：账户「礼品卡；信用卡」、持有人「；小明」、类型「其他；信用卡」、付款金额「2000；1500」，对应金额合计 3500。单账户付款金额必须留空，账户名称本身不能含分号。",
  balanceAdjustmentHint:
    "「余额变更」的金额为带符号差值：正数增加余额，负数减少余额，不能为 0。按收支、转账、余额变更的顺序导入。",
  incomeLinkHint:
    "「待报销」填「是」表示待报销；「原支出行」填写退款或报销对应的原支出明细在同一「收支」表中的行号（包含表头）。",
  photoColumnHint:
    "「收支」表末尾可增加「照片1」～「照片5」列，把图片插入对应格子；多行账单仅首行可以有照片。",
  transferAmountHint:
    "跨币种转账必须填写到账金额；同币种可留空或与金额相同。手续费可选，使用转出账户币种。",
  incomeExpenseColumnsTitle: "「收支」表列名（*为必填）",
  balanceAdjustmentColumnsTitle: "「余额变更」表列名（*为必填）",
  transferColumnsTitle: "「转账」表列名（*为必填）",
} as const;

export const dataImportFileFieldMessages = {
  description: "支持 300MB 以内的 Excel 文件，可以直接使用导出的文件。",
  chooseFileButton: "选择文件",
  reselectButton: "重新选择",
  checking: "正在检查…",
  noFileSelected: "尚未选择文件",
} as const;

export const dataImportResultMessages = {
  balanceAdjustmentCountLabel: (count: number) => `余额变更 ${count} 笔`,
  incomeExpenseCountLabel: (count: number) => `收支 ${count} 笔`,
  transferCountLabel: (count: number) => `转账 ${count} 笔`,
  photoCountLabel: (count: number) => `照片 ${count} 张`,
  failureTitle: (count: number) => `有 ${count} 处需要修改`,
  moreIssues: (count: number) => `还有 ${count} 处`,
  structuralTitle: "文件结构",
  successTitle: "可以导入",
  emptySummary: "没有需要导入的记录",
  rowIssue: (rows: number[], reason: string) =>
    `第 ${rows.join("、")} 行：${reason}`,
} as const;

export const dataImportExecutionMessages = {
  startButton: "开始导入",
  importingButton: "准备导入…",
  photoPrepareProgress: (done: number, total: number) =>
    `正在压缩照片 ${done}/${total}，请稍候`,
  uploadingHint: "正在上传，完成后就可以离开这个页面",
  successTitle: (count: number) => `已导入 ${count} 笔`,
  partialTitle: (success: number, failed: number) =>
    `已导入 ${success} 笔，${failed} 笔未导入`,
  failureTitle: "没有导入任何记录",
  holderMissingCount: (count: number) => `未匹配持有人 ${count} 笔`,
  createdPlaceholderCount: (count: number) => `新建了 ${count} 位待邀请成员`,
} as const;

/** 后台导入（#1242）的进度页与入口卡片。 */
export const importJobPageMessages = {
  pageTitle: "导入进度",
  loading: "导入进度加载中",
  sourceLabels: { excel: "Excel 导入", suishouji: "从随手记导入" },
  startedAt: (source: string, time: string) => `${source} · ${time} 开始`,
  statusLabels: {
    completed: "全部成功",
    failed: "没有导入",
    partial: "部分失败",
    preparing: "准备中",
    running: "导入中",
    stopped: "已停止",
    undone: "已撤回",
  },
  progress: (done: number, total: number) => `${done} / ${total} 笔`,
  successCount: (count: number) => `成功 ${count}`,
  failureCount: (count: number) => `失败 ${count}`,
  photoProgress: (done: number, total: number) => `照片 ${done} / ${total} 张`,
  leaveHint:
    "可以离开这个页面，或切到其他 App。导入会在后台继续，回来后在「数据导入导出」查看进度。",
  stopButton: "停止导入",
  stopPending: "停止中…",
  stopHint: "停止后，已导入的记录会保留。",
  stopConfirmTitle: "停止导入？",
  stopConfirmBody:
    "已导入的记录会保留，还没导入的部分不再导入。正在写入的这一小批会写完再停。",
  stopConfirmButton: "停止",
  stopSecondTitle: "真的要停止吗？",
  stopSecondBody: "停止后不能接着导入，剩下的部分需要重新导入文件。",
  stopSecondButton: "确定停止",
  stopSettlingHint: "正在写完停止前开始的这一小批，笔数稍后更新。",
  stoppedTitle: (success: number, total: number) =>
    `已停止，导入了 ${success} / ${total} 笔`,
  runningCardTitle: "正在后台导入",
  retryableTag: "可以直接重试",
  retryableHint: (count: number) => `已自动重试 ${count} 次`,
  needsFixTag: "需要先修改",
  needsFixHint: "在 App 里补上，或改文件",
  retryButton: (count: number) => `重试失败的 ${count} 笔`,
  retryPending: "重试中…",
  downloadFailedButton: "下载失败的行",
  downloadFailedPending: "准备中…",
  failedRowsHint:
    "只会重新导入失败的部分，不会重复。下载的文件带「失败原因」列，改好后直接导入这份文件。",
  failedRowsFileName: (fileName: string) =>
    `${fileName.replace(/\.xlsx$/i, "")}_失败的行.xlsx`,
  downloadFailed: "下载失败的行没有成功，请稍后重试。",
  detailTitle: "导入详情",
  undoButton: "撤回这次导入",
  undoLoading: "读取中…",
  undoConfirmTitle: "撤回这次导入？",
  undoConfirmBody: ({
    editedCount,
    linkedCount,
    photoCount,
    recordCount,
  }: ImportJobUndoSummary) =>
    [
      photoCount > 0
        ? `将删除这次导入的 ${recordCount} 笔记录和 ${photoCount} 张照片，账户余额会随之恢复。`
        : `将删除这次导入的 ${recordCount} 笔记录，账户余额会随之恢复。`,
      editedCount > 0 ? `其中 ${editedCount} 笔导入后改过，也会一起删除。` : "",
      linkedCount > 0
        ? `另有 ${linkedCount} 笔退款或报销关联着这些支出，也会一起删除。`
        : "",
      "导入时新建的账户、商家、分类会保留。此操作不能撤销。",
    ].join(""),
  undoConfirmButton: "撤回",
  undoSecondTitle: "真的要撤回吗？",
  undoSecondBody: (count: number) =>
    `${count} 笔记录会被删除，删除后不能恢复。`,
  undoSecondButton: "确定撤回",
  undoWindowHint: (minutes: number) => `导入结束后 ${minutes} 分钟内可以撤回`,
  undoPending: "撤回中…",
  undoneTitle: "已撤回这次导入",
  undoneHint: "这次导入的记录已删除，账户余额已恢复。",
} as const;

/** 导入记录页（#1242）：最近 30 天的导入。 */
export const importJobHistoryMessages = {
  title: "导入记录",
  subtitle: "最近 30 天的导入",
  loading: "导入记录加载中",
  empty: "最近 30 天没有导入",
  rowMeta: (source: string, time: string) => `${source} · ${time}`,
  today: "今天",
  yesterday: "昨天",
  chip: {
    completed: (success: number) => `全部成功 · ${success} 笔`,
    failed: "没有导入",
    partial: (failed: number) => `部分失败 · ${failed} 笔`,
    preparing: "准备中",
    running: (done: number, total: number) => `导入中 ${done}/${total}`,
    stopped: (done: number, total: number) => `已停止 · ${done}/${total}`,
    undone: "已撤回",
  },
} as const;

export const dataImportHolderMappingMessages = {
  title: (count: number) => `有 ${count} 位持有人需要确认对应的成员`,
  cardTitle: (name: string) => `「${name}」`,
  recordCount: (count: number) => `涉及 ${count} 条记录`,
  ambiguousHint: "账本中有多位同名成员，请选择对应的一位",
  selectLabel: "对应到",
  noHolderOption: "无持有人",
  memberGroupLabel: "成员",
  newPlaceholderOption: (name: string) => `新建待邀请成员「${name}」`,
  cancelButton: "取消导入",
  confirmButton: "继续导入",
} as const;

/** 导入文件「账户类型」列（含转账表的转出 / 转入账户类型）的行校验错误。 */
export const dataImportAccountTypeMessages = {
  required: (column: string) =>
    `${column}不能为空，请填写：${accountTypeLabelsText}。`,
  invalid: (column: string, value: string) =>
    `${column}「${value}」无法识别，请填写：${accountTypeLabelsText}。`,
} as const;

/** 随手记导入页（#876 #1144）。 */
export const suishoujiImportMessages = {
  title: "从随手记导入",
  subtitle: "把随手记导出的 Excel 导入当前账本",
  loading: "随手记导入页面加载中",
  fileDescription:
    "在随手记 App 里导出 Excel 文件（可以带图片），选择后会自动检查。",
  sheetCounts: {
    expense: (count: number) => `支出 ${count} 笔`,
    income: (count: number) => `收入 ${count} 笔`,
  },
  memberColumnHint: "「成员」列不会导入",
  liabilityHint:
    "「负债变更」按余额变更导入；随手记里欠款为正数，本应用里欠款为负数，会反号导入",
  transferPhotosHint: (count: number) => `转账的 ${count} 张照片不会导入`,
  renamedCategoriesHint: (names: string[]) =>
    `分类「${names.join("」「")}」与系统分类同名，会加上「（随手记）」导入`,
  merchant: {
    title: "商家",
    columnCount: "商家栏已填写",
    noteCount: "从备注识别出商家",
    noneCount: "没有商家",
    adjust: "调整",
    count: (count: number) => `${count} 笔`,
    candidateHint: (count: number) =>
      `其中 ${count} 笔的备注里可能有商家，点「调整」确认`,
    noMerchantTitle: (count: number) => `没有商家的 ${count} 笔`,
    importAsNone: "记为「无商家」导入",
    fixInFile: "先不导入，我去文件里补上商家",
    fixHint:
      "在随手记导出的文件里，给下面这些行的「商家」栏填上商家，然后点上方「重新选择」。",
    rowLabel: (sheet: string, rowNumber: number) =>
      `${sheet} 第 ${rowNumber} 行`,
    emptyNote: "（无备注）",
    showAll: (count: number) => `显示全部 ${count} 笔`,
    similarTitle: "写法相近的商家",
    similarCount: (count: number) => `${count} 组`,
    similarStatus: (merged: number, rest: number) =>
      merged === 0
        ? "可以合并成一个商家导入"
        : rest === 0
          ? `已合并 ${merged} 组`
          : `已合并 ${merged} 组，还有 ${rest} 组没合并`,
  },
  similarMerchantDrawer: {
    title: "写法相近的商家",
    close: "关闭",
    hint: "勾选的会合并成一个商家，用选中的名称导入；其他写法存为别名。",
    mergeLabel: "合并为一个商家",
    mergeAriaLabel: (names: string) => `合并 ${names}`,
    nameTitle: "合并后的名称",
    count: (count: number) => `${count} 笔`,
    existing: "账本里已有",
    confirm: "确定",
  },
  noteMerchantDrawer: {
    title: "备注里的商家",
    close: "关闭",
    knownTitle: "认识的商家",
    knownHint: "和账本、文件里的商家或常见商家同名",
    candidateTitle: (count: number) => `可能是商家（共 ${count} 笔）`,
    candidateHint: "勾选的才当作商家；名字拆得不对可以点铅笔改",
    selectAll: "全选",
    selectNone: "全不选",
    count: (count: number) => `${count} 笔`,
    example: (note: string, restNote: string) =>
      `「${note}」→ ${restNote ? `备注「${restNote}」` : "备注留空"}`,
    checkboxLabel: (name: string) => `把「${name}」当作商家`,
    editName: (name: string) => `修改商家名：${name}`,
    editTitle: "修改商家名",
    nameLabel: "商家名",
    nameRequired: "商家名不能为空",
    cancel: "取消",
    confirm: "确定",
  },
  crossCurrencyTransfers: {
    title: (count: number) => `跨币种转账 ${count} 笔`,
    hint: "随手记只导出了转出金额，到账金额按转账当天的汇率算出后导入",
    rowLabel: (rowNumber: number) => `转账 第 ${rowNumber} 行`,
    sourceAmount: (amount: string) => `转出 ${amount}`,
    targetAmount: (amount: string) => `到账 ${amount}`,
    rateMissing: "查不到汇率，请重新选择文件再试",
  },
  project: {
    title: (count: number) => `有 ${count} 笔填了「项目」`,
    hint: "本应用没有「项目」，可以写进备注保留下来",
    toNote: "写进备注",
    discard: "不导入",
  },
  photos: {
    title: "一起导入照片",
    hint: (count: number) => `文件里有 ${count} 张照片，导入需要更久`,
  },
  accounts: {
    title: "账户类型",
    hint: "按账户名称自动判断，不对可以改",
    typeLabel: (name: string) => `「${name}」的账户类型`,
  },
  fixFileButton: "补完商家后重新选择文件",
} as const;
