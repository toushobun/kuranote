export const merchantPreset = {
  chooserTitle: "新增商家",
  fromPreset: "从预设添加",
  manual: "手动添加",
  title: "从预设添加商家",
  noTemplate: "暂无可用的商家预设",
  close: "关闭",
  cancel: "取消",
  submit: "添加 {count} 个商家",
  success: "已添加 {count} 个商家",
  failureTitle: "添加失败",
  loading: "正在读取预设商家…",
  loadFailureTitle: "读取失败",
  nameMatch: {
    title: "预设里有「{name}」",
    fill: "填进表单",
    add: "直接添加",
    dismiss: "不用预设",
  },
  checklist: {
    added: "已添加",
    groupCheckboxLabel: "选择「{name}」的全部商家",
    groupSelectedCount:
      "{selected} / {total}{addedPresent, select, true { · 已添加 {added}} other {}}",
  },
} as const;
