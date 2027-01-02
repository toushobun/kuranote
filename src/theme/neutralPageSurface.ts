/**
 * 管理页、「我的」及其子页的中性底色（#269 界面美感改版，用户选 ④）：
 * 浅灰底、纯白卡片、不加阴影；主题色只留给金额、选中和按钮文字等强调处。
 * 首页、记账页仍用主题暖色背景。
 */
export const neutralPageSurfaceColors = {
  border: "#ececee",
  card: "#ffffff",
  page: "#f4f4f6",
} as const;

// 主题的页面底色是渐变，固定顶栏按 background-image 铺底；纯色写成单色渐变，两种写法都能用。
export const neutralPageBackground = `linear-gradient(${neutralPageSurfaceColors.page}, ${neutralPageSurfaceColors.page})`;

/** 在页面外层覆盖主题的底色 / 卡片变量，里面的组件不用改。 */
export const neutralPageSurfaceSx = {
  "--user-theme-card-bg": neutralPageSurfaceColors.card,
  "--user-theme-card-border": neutralPageSurfaceColors.border,
  "--user-theme-card-shadow": "none",
  "--user-theme-page-bg": neutralPageBackground,
  // 输入框默认是奶油色底，放在白卡 / 浅灰底上显得发黄，这几页统一用白色。
  "& .MuiOutlinedInput-root": {
    backgroundColor: neutralPageSurfaceColors.card,
  },
} as const;

export const neutralPageSurfaceAttribute = "data-page-surface";

// iPhone 上下拉回弹时露出的是 html 背景，这几页也换成中性底色。
export const neutralPageSurfaceGlobalStyles = {
  [`html:has([${neutralPageSurfaceAttribute}="neutral"])`]: {
    background: neutralPageSurfaceColors.page,
  },
} as const;
