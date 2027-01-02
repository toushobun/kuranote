export const appZIndex = {
  bottomNavigation: 1400,
  bottomSheet: 1420,
  dialog: 1500,
  dropdown: 1520,
  snackbar: 1580,
  tooltip: 1600,
  // 切换语言的幕布盖住一切，直到新语言的页面出来。
  localeSwitchCurtain: 1700,
} as const;

// 金额键盘以 Drawer 形式弹出，且可能在账户编辑等 Dialog 场景内触发，
// 需要明确高于 dialog / dropdown，故在 dropdown 基础上派生，
// 避免直接抬高全局 bottomSheet 层级、影响其他底部弹层。
export const amountKeypadZIndex = appZIndex.dropdown + 30;

// 确认框可能从底部抽屉（账户选择、备注、时间等，与金额键盘同层）里弹出，
// 需要显示在这些抽屉之上；确认框总是由用户操作触发、处于最上层，仍低于反馈提示。
export const confirmDialogZIndex = amountKeypadZIndex + 10;

// 从居中弹窗里打开的底部抽屉（如编辑分类弹窗里的合并小分类）：高于 dialog，低于下拉菜单。
export const dialogDrawerZIndex = appZIndex.dialog + 10;

// 记账抽屉设置菜单打开的管理页叠层（管理商家 / 管理分类）：盖住记账页与其上的抽屉、菜单，低于确认框。
export const managementPageOverlayZIndex = amountKeypadZIndex + 5;

// 底部抽屉里再打开的选择抽屉（如明细筛选的选分类 / 选商家）：盖住下层抽屉，低于居中弹窗。
export const stackedBottomSheetZIndex = appZIndex.bottomSheet + 10;

// 列表多选时的底部操作栏：盖住底部导航（含向上溢出的记账按钮），低于底部抽屉与弹窗。
export const listSelectionBarZIndex = appZIndex.bottomNavigation + 10;
