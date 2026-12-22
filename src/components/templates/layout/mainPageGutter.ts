// 主页面（首页 / 明细 / 统计 / 我的）在手机上的左右边距，以首页卡片到屏幕两边的距离为准。
// AppShell 的 MUI Container 在手机上自带 16px 左右内边距，各页面以此为基准换算。
const appShellGutterXs = 2;
const mainPageGutterXs = 1;

// 页面内容区左右边距：卡片外缘到屏幕两边的距离。
export const mainPageGutterX = { xs: mainPageGutterXs };

// 内容仍在 AppShell Container 内的页面，用负 margin 抵消多出来的内边距。
export const mainPageGutterInsetSx = {
  mx: { xs: mainPageGutterXs - appShellGutterXs },
  width: {
    xs: `calc(100% + ${(appShellGutterXs - mainPageGutterXs) * 2 * 8}px)`,
  },
};

// 需要铺满屏幕宽度的页面框（首页背景、明细页底色）：先抵消 AppShell 内边距，再自行留出主页面边距。
export const mainPageFullBleedSx = {
  mx: { xs: -appShellGutterXs, sm: "calc(50% - 50vw)" },
  width: { xs: `calc(100% + ${appShellGutterXs * 2 * 8}px)`, sm: "100vw" },
};
