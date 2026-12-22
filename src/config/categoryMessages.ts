export const categoryPageMessages = {
  title: "分类管理",
  backToSettings: "返回设置",
  subtitle: "管理收入和支出分类",
  loading: "分类数据加载中",
  typeTabsLabel: "分类类型",
} as const;

export const categorySuccessMessages = {
  create: "新增成功",
  update: "保存成功",
  archive: "归档成功",
  merge: "合并成功",
} as const;

/** 小分类拖到其他大分类（#1257）。 */
export const categoryMoveMessages = {
  moved: (name: string, parentName: string) =>
    `已把「${name}」移到「${parentName}」，以前的记录也会算在「${parentName}」里`,
  dropHint: (parentName: string) => `松手移到「${parentName}」`,
  failureTitle: "小分类移动失败",
} as const;

/** 合并小分类（#1257），流程与合并商家一致。 */
export const categoryMergeMessages = {
  entry: "合并到其他小分类",
  pickTitle: "与哪个小分类合并",
  pickDescription: (name: string) =>
    `选一个小分类，「${name}」的记录会和它合在一起。`,
  searchPlaceholder: "搜索小分类",
  searchEmpty: "没有找到匹配的小分类",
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
  keepDetails: "保留一方的名称、图标和所在大分类；另一个小分类会被归档",
  deletedRecords: "已删除的记录不改，统计不受影响",
  irreversible: "合并后不能撤销",
  submit: "合并",
  errorTitle: "小分类合并失败",
} as const;

export const categoryArchiveMessages = {
  action: "归档该分类",
} as const;

export const categoryArchiveConfirmMessages = {
  title: "归档该分类？",
  description: "归档后该分类不会在记账选择中显示，确定要归档吗？",
  confirm: "归档",
} as const;

export const categorySystemMessages = {
  badge: "系统",
  locked: "系统分类不可修改、删除或归档。",
  invalid: "系统分类的类型或归属不正确。",
  parentLocked: "系统大分类下不能新增其他小分类。",
  nameReserved: "「特殊收入」「退款」「报销」是系统保留名称，请使用其他名称。",
} as const;

export const categorySearchMessages = {
  placeholder: (typeLabel: string) => `搜索${typeLabel}分类`,
  emptyTitle: "没有找到匹配的分类",
  emptyDescription: "试试其他分类名称，或清空搜索查看全部分类。",
} as const;

export const categoryCreateMessages = {
  title: "新增分类",
  failure: "分类新增失败",
} as const;
