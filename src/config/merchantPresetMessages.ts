import { regionPresetMessages } from "./regionPresetMessages";

export const merchantPresetMessages = {
  chooserTitle: "新增商家",
  fromPreset: "从预设添加",
  manual: "手动添加",
  title: "从预设添加商家",
  noTemplate: "暂无可用的商家预设",
  close: "关闭",
  cancel: "取消",
  submit: (count: number) => `添加 ${count} 个商家`,
  success: (count: number) => `已添加 ${count} 个商家`,
  failureTitle: "添加失败",
  loading: "正在读取预设商家…",
  loadFailureTitle: "读取失败",
  nameMatch: {
    title: (name: string) => `预设里有「${name}」`,
    fill: "填进表单",
    add: "直接添加",
    dismiss: "不用预设",
  },
  checklist: {
    alsoIn: regionPresetMessages.alsoIn,
    added: "已添加",
    groupCheckboxLabel: (name: string) => `选择「${name}」的全部商家`,
    groupSelectedCount: (selected: number, total: number, added: number) =>
      `${selected} / ${total}${added > 0 ? ` · 已添加 ${added}` : ""}`,
  },
};
