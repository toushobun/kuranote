export const categoryUi = {
  CategoryList: {
    emptyTitle: "还没有分类",
    emptyTypeTitle: "还没有{type}分类",
    editTitle: "编辑分类",
    nameLabel: "分类名称",
    save: "保存",
  },
  CategoryForm: {
    nameLabel: "分类名称",
    namePlaceholder: "例如：餐饮、工资、交通",
    typeLabel: "分类类型",
    parentHelper: "留空即为大分类",
    parentLabel: "上级分类",
    noParent: "无上级分类",
  },
  CategoriesActionState: {
    createFailed: "分类新增失败",
    updateFailed: "分类更新失败",
    sortFailed: "分类排序保存失败",
  },
  useCategoryList: {
    sortFailedMessage: "分类排序保存失败，请稍后重试。",
  },
  CategoryIconField: {
    fieldLabel: "分类图标",
  },
  CategoryDialogActions: {
    cancel: "取消",
  },
} as const;
