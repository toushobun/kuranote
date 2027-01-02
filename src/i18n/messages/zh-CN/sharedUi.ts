export const sharedUi = {
  ItemIconField: {
    currentIcon: "当前{fieldLabel}：{iconLabel}",
    title: "选择图标",
    searchLabel: "搜索图标",
    all: "全部",
    selectIcon: "选择{label}图标",
    cancel: "取消",
    confirm: "确定",
  },
  GroupedIconPicker: {
    currentIcon: "当前{fieldLabel}：{iconLabel}",
    title: "选择图标",
    searchLabel: "搜索图标",
    iconCount: "{count}个图标",
    selectIcon: "选择{label}图标",
    cancel: "取消",
    confirm: "确定",
  },
  useInstantSetting: {
    failure: "保存失败",
    success: "保存成功",
  },
  OperationFeedbackDialogs: {
    cancel: "取消",
    confirm: "确认",
    delete: "删除",
    close: "关闭",
  },
  ErrorState: {
    description: "请稍后再试，或返回上一页重新操作。",
    title: "发生错误",
    retry: "重试",
  },
  StepProgress: {
    completed: "已完成",
    upcoming: "未开始",
  },
  SearchIllustration: {
    empty: "搜索无结果插图",
    guide: "搜索引导插图",
  },
  LoadingState: {
    description: "数据读取中，请稍等。",
    title: "读取中",
  },
} as const;
