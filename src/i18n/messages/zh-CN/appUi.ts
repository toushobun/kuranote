export const appUi = {
  editError: {
    retryLater: "请稍后再试。",
    descriptionWithDigest: "{description}错误编号：{digest}",
    pageTitle: "编辑记账",
    subtitle: "读取编辑数据时发生错误。",
    title: "编辑记账读取失败",
    retry: "重新读取编辑数据",
  },
  tokenError: {
    backToHome: "返回首页",
    reload: "重新加载",
    description: "请稍后重试，或联系账本管理员重新发送邀请。",
    title: "邀请页面暂时无法加载",
  },
  merchantsError: {
    retry: "重新读取",
    description: "商家信息暂时无法读取，请稍后再试。",
    title: "商家信息读取失败",
  },
  notFoundMessages: {
    title: "找不到这个页面",
    backToTransactions: "返回记录列表",
  },
  tokenLoading: {
    loading: "邀请确认页加载中",
  },
  indexLoading: {
    loading: "页面数据加载中",
  },
  statisticsLoading: {
    loading: "页面数据加载中",
  },
  newLoading: {
    loading: "新增商家页面准备中，请稍等。",
  },
  pageRefreshing: "获取最新信息",
  dashboardLoading: {
    loading: "页面数据加载中",
  },
} as const;
