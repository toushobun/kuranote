export const categoryPageMessages = {
  title: "分类管理",
  backToSettings: "返回设置",
  backToCategories: "返回分类管理",
  loading: "分类数据加载中",
  typeTabsLabel: "分类类型",
  editLabel: (name: string) => `编辑${name}`,
  childCount: (count: number) => `${count} 个小分类`,
  childEmpty: "还没有小分类",
} as const;

export const categorySuccessMessages = {
  create: "新增成功",
  update: "保存成功",
  archive: "删除成功",
  merge: "合并成功",
} as const;

/** 小分类拖到其他大分类（#1257）。 */
export const categoryMoveMessages = {
  moved: (name: string, parentName: string) =>
    `已把「${name}」移到「${parentName}」`,
  dropHint: (parentName: string) => `松手移到「${parentName}」`,
  failureTitle: "小分类移动失败",
} as const;

/** 合并小分类（#1257），流程与合并商家一致。 */
export const categoryMergeMessages = {
  entry: "合并到其他小分类",
  pickTitle: "与哪个小分类合并",
  searchPlaceholder: "搜索小分类",
  optionsEmpty: "没有可以合并的小分类",
  recordCount: (count: number) => `${count} 笔记录`,
  similar: "名称相近",
  close: "关闭",
  back: "返回",
  confirmTitle: "合并小分类",
  sideCaption: (parentName: string, count: number) =>
    `${parentName} · ${count} 笔`,
  keepTitle: "合并后保留",
  keepOption: (name: string, parentName: string) => `${name}（${parentName}）`,
  recordsMoved: (
    removeName: string,
    keepName: string,
    moved: number,
    total: number,
  ) =>
    `「${removeName}」的 ${moved} 笔记录会改到「${keepName}」，合计 ${total} 笔`,
  irreversible: "合并后不能撤销",
  submit: "合并",
  errorTitle: "小分类合并失败",
} as const;

export const categoryArchiveMessages = {
  action: "删除该分类",
} as const;

export const categoryArchiveConfirmMessages = {
  title: "删除该分类？",
  description: "删除后该分类不会在记账选择中显示，确定要删除吗？",
  confirm: "删除",
} as const;

export const categorySystemMessages = {
  badge: "系统",
  locked: "系统分类不可修改或删除。",
  invalid: "系统分类的类型或归属不正确。",
  parentLocked: "系统大分类下不能新增其他小分类。",
  nameReserved: "「特殊收入」「退款」「报销」是系统保留名称，请使用其他名称。",
} as const;

export const categorySearchMessages = {
  placeholder: (typeLabel: string) => `搜索${typeLabel}分类`,
} as const;

export const categoryCreateMessages = {
  title: "新增分类",
  failure: "分类新增失败",
} as const;

/** 分类管理多选删除小分类（#1327）。 */
export const categoryBatchDeleteMessages = {
  confirmDescription: "删除后不会在记账选择中显示，既有记录仍会保留。",
  confirmTitle: (count: number) => `删除 ${count} 个小分类？`,
  deleted: (count: number) => `已删除 ${count} 个小分类`,
  nothingDeleted: "没有删除任何小分类",
  skipped: (count: number) => `${count} 个小分类已经被删除`,
  unit: "个小分类",
} as const;

/** 分类图标选择。 */
export const categoryIconFieldMessages = {
  searchPlaceholder: "例如：啤酒、宠物、房租",
} as const;
