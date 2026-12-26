/** 列表多选（#1327）共用文案。unit 由各列表传入（笔、个商家等）。 */
export const listSelectionMessages = {
  clearAll: "取消全选",
  delete: (count: number, unit: string) => `删除 ${count} ${unit}`,
  enter: "选择",
  exit: "退出选择",
  selectAll: "全选",
  selected: (count: number, unit: string) => `已选 ${count} ${unit}`,
} as const;

/** 列表行左滑快捷操作（#1387）的按钮文案。 */
export const listRowSwipeMessages = {
  copy: "复制",
  delete: "删除",
  deleteSuccess: "删除成功",
} as const;
