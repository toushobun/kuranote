// iPhone 主屏幕 App 模式下，状态栏下方约 32px 的内容会被系统模糊。
// 有顶部安全区时用这段距离避开模糊区域；浏览器里安全区为 0，这段距离也为 0。
export const statusBarBlurClearance =
  "min(32px, env(safe-area-inset-top, 0px))";
