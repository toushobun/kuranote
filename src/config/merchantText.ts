export const merchantPageMessages = {
  title: "商家管理",
  backToSettings: "返回设置",
  backToMerchants: "返回商家管理",
  back: "返回",
} as const;

export const merchantText = {
  cancel: "取消",
  saveMerchant: "保存商家",
  reorderErrorTitle: "商家排序失败",
  addCategory: "新增分类",
  addAliasShort: "添加",
  aliasCount: (count: number) => `别名 ${count} 个`,
  aliasDuplicateError: "别名与正式名或已有别名重复。",
  aliasEmptyError: "请输入非空的别名。",
  aliasEmptyHint: "还没有别名。",
  archiveAliasConfirmTitleFor: (name: string) => `删除别名「${name}」？`,
  closeDisplayName: "关闭显示名抽屉",
  confirmDisplayName: "确定",
  deleteAlias: "删除",
  formalNameTitle: "正式名",
  newAliasPlaceholder: "输入新的别名",
  openDisplayName: "管理显示名与别名",
  aliasLabel: "别名",
  archive: "删除商家",
  archiveCategory: "删除分类",
  archiveConfirmTitle: "删除商家？",
  archiveDescription: "删除后不会出现在新的记账选项中，既有记录仍会保留。",
  archiveSuccess: "删除成功",
  categoryCreateSuccess: "新增成功",
  categoryArchiveErrorTitle: "分类删除失败",
  categoryCreateErrorTitle: "分类新增失败",
  untaggedCategory: "其他",
  categoryIconLabel: "分类图标",
  categoryEmpty: "当前分类下还没有商家。",
  create: "新增商家",
  createCategorySubmit: "新增",
  saveCategorySubmit: "保存",
  editCategoryLabel: (name: string) => `编辑${name}`,
  editMerchantLabel: (name: string) => `编辑${name}`,
  groupMerchantCount: (count: number) => `${count} 个商家`,
  searchPlaceholder: "搜索商家名称、别名、备注",
  searchAriaLabel: "搜索商家",
  createErrorTitle: "商家新增失败",
  categoryNameLabel: "分类名称",
  categoryReorderErrorTitle: "分类排序失败",
  categoryReorderFallback: "分类排序保存失败，请稍后重试。",
  categoryUpdateErrorTitle: "分类更新失败",
  edit: "编辑商家",
  editCategoryTitle: "编辑分类",
  editErrorTitle: "商家更新失败",
  nameLabel: "商家名称",
  namePlaceholder: "例如：Amazon",
  tagsLabel: "商家分类",
  tagsEmpty: "暂无可选分类，可在商家管理页新增。",
  noteLabel: "备注（可选）",
  notePlaceholder: "例如：日常购物与杂货采购",
  preferredHelper: "别名也能搜到",
  preferredErrorTitle: "展示名更新失败",
  preferredSuccess: "显示名切换成功",
  displayNameOptionLabel: (name: string, selected: boolean) =>
    selected ? `${name}是当前展示名` : `将${name}设为展示名`,
  removeAliasLabel: (name: string) => `移除别名${name}`,
  preferredTitle: "显示名",
  save: "保存修改",
  saveSuccess: "保存成功",
  websiteLabel: "商家网址",
  websitePlaceholder: "例如：https://www.example.com",
} as const;

/** 商家管理页的空状态。 */
export const merchantEmptyText = {
  noneAlt: "小店和门口的猫咪",
  noneTitle: "还没有商家",
  noneReadonlyDescription: "当前账本还没有可查看的商家。",
  createFirst: "添加第一个商家",
} as const;

/** 搜索商家时，命中的不是显示名时在小字里说明命中了什么。 */
export const merchantSearchMatchText = {
  formal: (text: string) => `正式名：${text}`,
  alias: (text: string) => `别名：${text}`,
  note: (text: string) => `备注：${text}`,
} as const;

/** 合并商家（#1237）。 */
export const merchantMergeText = {
  entryTitle: "合并到其他商家",
  pickTitle: "与哪个商家合并",
  ledgerTab: "账本里的商家",
  presetTab: "从预设选",
  presetSearchPlaceholder: "搜索预设商家",
  emptyPresets: "没有可以合并的预设商家。",
  presetCaption: (
    tagNames: readonly string[],
    regionNames: readonly string[],
  ) =>
    [tagNames.join("、"), regionNames.join("、")].filter(Boolean).join(" · "),
  presetBadge: "预设商家 · 将添加到账本",
  presetSubmit: "添加并合并",
  searchPlaceholder: "搜索商家",
  emptyOptions: "没有其他商家可以合并。",
  recordCount: (count: number) => `${count} 笔记录`,
  similarHint: "写法相近",
  confirmTitle: "合并商家",
  sideCount: (count: number) => `${count} 笔`,
  nameTitle: "合并后的名称",
  recordsMoved: (
    source: string,
    target: string,
    count: number,
    total: number,
  ) => `「${source}」的 ${count} 笔记录会改到「${target}」，合计 ${total} 笔`,
  aliasKept: (name: string) => `「${name}」会保留为别名`,
  irreversible: "合并后不能撤销",
  submit: "合并",
  back: "重新选择",
  close: "关闭",
  errorTitle: "商家合并失败",
  success: "合并成功",
} as const;

/** 商家管理多选删除（#1327）。 */
export const merchantBatchDeleteMessages = {
  confirmDescription: "删除后不会出现在新的记账选项中，既有记录仍会保留。",
  confirmTitle: (count: number) => `删除 ${count} 个商家？`,
  deleted: (count: number) => `已删除 ${count} 个商家`,
  nothingDeleted: "没有删除任何商家",
  skipped: (count: number) => `${count} 个商家已经被删除`,
  unit: "个商家",
} as const;

/** 商家消费详情页（#1502）。 */
export const merchantDetailMessages = {
  back: "返回",
  countLabel: "笔数",
  countValue: (count: number) => `${count} 笔`,
  edit: (name: string) => `编辑${name}`,
  latestLabel: "最近一次",
  monthlyAverageLabel: "月均",
  monthLabel: (month: number) => `${month}月`,
  nextYear: "下一年",
  previousYear: "上一年",
  summaryCardLabel: (name: string) => `${name}的消费详情`,
  totalLabels: { expense: "累计支出", income: "累计收入" },
  monthlyTitles: { expense: "每月支出", income: "每月收入" },
  yearLabel: (year: number) => `${year}年`,
} as const;
