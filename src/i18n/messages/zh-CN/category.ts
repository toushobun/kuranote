export const category = {
  page: {
    title: "分类管理",
    backToSettings: "返回设置",
    backToCategories: "返回分类管理",
    loading: "分类数据加载中",
    typeTabsLabel: "分类类型",
    editLabel: "编辑{name}",
    childCount: "{count} 个小分类",
    childEmpty: "还没有小分类",
  },
  success: {
    create: "新增成功",
    update: "保存成功",
    archive: "删除成功",
    merge: "合并成功",
  },
  /** 小分类拖到其他大分类（#1257）。 */
  move: {
    moved: "已把「{name}」移到「{parentName}」",
    dropHint: "松手移到「{parentName}」",
    failureTitle: "小分类移动失败",
  },
  /** 合并小分类（#1257），流程与合并商家一致。 */
  merge: {
    entry: "合并到其他小分类",
    pickTitle: "与哪个小分类合并",
    searchPlaceholder: "搜索小分类",
    optionsEmpty: "没有可以合并的小分类",
    recordCount: "{count} 笔记录",
    similar: "名称相近",
    close: "关闭",
    back: "返回",
    confirmTitle: "合并小分类",
    sideCaption: "{parentName} · {count} 笔",
    keepTitle: "合并后保留",
    keepOption: "{name}（{parentName}）",
    recordsMoved:
      "「{removeName}」的 {moved} 笔记录会改到「{keepName}」，合计 {total} 笔",
    irreversible: "合并后不能撤销",
    submit: "合并",
    errorTitle: "小分类合并失败",
  },
  archive: {
    action: "删除该分类",
  },
  archiveConfirm: {
    title: "删除该分类？",
    confirm: "删除",
  },
  system: {
    locked: "系统分类不可修改或删除。",
    invalid: "系统分类的类型或归属不正确。",
    parentLocked: "系统大分类下不能新增其他小分类。",
    nameReserved:
      "「特殊收入」「退款」「报销」是系统保留名称，请使用其他名称。",
  },
  search: {
    placeholder: "搜索{typeLabel}分类",
  },
  create: {
    title: "新增分类",
    failure: "分类新增失败",
  },
  /** 分类图标选择。 */
  iconField: {
    searchPlaceholder: "例如：啤酒、宠物、房租",
  },
  /** 分类管理多选删除小分类（#1327）。 */
  batchDelete: {
    confirmTitle: "删除 {count} 个小分类？",
    deleted: "已删除 {count} 个小分类",
    nothingDeleted: "没有删除任何小分类",
    skipped: "{count} 个小分类已经被删除",
    unit: "个小分类",
  },
  /** 系统分类的名称（按 system_key 翻译，#1148）。库里存的是简体中文。 */
  systemNames: {
    special_income: "特殊收入",
    refund: "退款",
    reimbursement: "报销",
    system_expense: "系统分类",
    consumption_tax: "税费",
    discount: "优惠抵扣",
    transfer_fee: "手续费",
  },
} as const;
