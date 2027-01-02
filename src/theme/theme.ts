import { createTheme } from "@mui/material/styles";

import { typographyFontFamilies, typographyStyles } from "./typographyTokens";
import { appZIndex } from "./zIndex";

const fontFamily = typographyFontFamilies.body;

export const designTokens = {
  color: {
    background: {
      app: "#FDF8F0",
      paper: "#FFFDF8",
      subtle: "#F7EFE5",
    },
    border: {
      subtle: "rgba(200, 185, 168, 0.45)",
    },
    brand: {
      main: "#E8930A",
      light: "#FEF3DC",
      dark: "#C47A08",
    },
    text: {
      primary: "#3D2E22",
      secondary: "#7A6A5E",
    },
  },
  size: {
    buttonMinHeight: 40,
    // 同页继续加载的居中小转圈（InlineLoading）。
    inlineLoadingSpinner: 22,
    inlineLoadingMinHeight: 56,
  },
  radius: {
    sm: 8,
    item: 12,
    md: 16,
    lg: 24,
    xl: 32,
    full: 999,
  },
  opacity: {
    // 展开 / 选择等不跳转的行：按下与悬停时叠一层文字色（Material 3「状态层」，暖棕跟卡片同色调）。
    rowPressed: 0.1,
    rowHover: 0.05,
    disabled: 0.56,
  },
  motion: {
    skeletonFade: 200,
    // 进入下一层页面：新页从右推入、旧页向左退；返回时反向（iOS 式推入）。
    navigationPush: {
      duration: 300,
      easing: "cubic-bezier(0.32, 0.72, 0, 1)",
      underOffset: "-25%",
      // 新页面迟迟没有提交（未预读取）时不再等待动画，直接显示。
      maxWait: 400,
      pressRelease: 150,
      pressMoveThreshold: 8,
      // 长按列表项进入多选（#1327）。
      longPressDelay: 500,
    },
    // 列表行左滑露出快捷操作（#1387）。
    swipeActions: {
      // 每个操作按钮的宽度（px）。
      actionWidth: 76,
      // 从屏幕左缘这么近开始的手势留给系统返回，不算左滑（px）。
      edgeIgnore: 24,
      // 横向位移至少是纵向的这么多倍才算左滑，一旦判定就锁住不再滚动。
      directionRatio: 0.8,
      // 按钮全部露出后继续左拉，按钮变宽的比例（阻力）。
      overStretch: 0.5,
      // 松手后收回 / 打开 / 按钮弹回原宽的时长（ms）。
      settle: 250,
    },
    // 底部导航切换主页面：按导航顺序整页左右滑动（#1383）。
    navigationTab: {
      duration: 320,
    },
    // 记一笔从导航记账按钮中心圆形展开铺满屏幕，关闭时反向收回（#1383）。
    // 圆里先是主题色浅色，记一笔在展开后段淡入、收回前段褪去。
    navigationReveal: {
      expand: 420,
      collapse: 340,
      easing: "cubic-bezier(0.2, 0, 0, 1)",
      contentFadeInFrom: 0.4,
      contentFadeOutBy: 0.45,
    },
    actionButton: {
      pendingDelay: 150,
      minVisible: 400,
      press: 120,
    },
    // 底部导航「记一笔」主按钮：按下像果冻一样压扁，松手带回弹（#1477）。
    quickRecordPress: {
      press: 90,
      release: 280,
      squashX: 1.1,
      squashY: 0.86,
    },
    // 点「记一笔」时从按钮迸出的一圈主题色爪印（#1477）。
    quickRecordPawBurst: {
      count: 5,
      distance: 52,
      duration: 300,
    },
    // 底部导航选中项：浅色底块弹性滑到新标签，猫爪印沿弧线跳过去（#1477）。
    bottomNavigationIndicator: {
      slide: 460,
      hop: 440,
      hopHeight: 14,
      iconPop: 400,
      spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      hopEasing: "cubic-bezier(0.45, 0, 0.25, 1)",
    },
    // 通用折叠 / 展开时长（毫秒）。
    collapse: 280,
    presetDisclosure: {
      duration: { enter: 220, exit: 180 },
      easing: {
        enter: "cubic-bezier(0.2, 0, 0, 1)",
        exit: "cubic-bezier(0.4, 0, 0.6, 1)",
      },
    },
    // 一次性庆祝画面（创建账本完成、加入账本）的节奏（毫秒）。
    celebration: {
      // 画面出现后再放礼花，避免和进场动画抢帧。
      confettiDelay: 150,
      // 统计数字从 0 跳到最终值。
      countUpDelay: 300,
      countUp: 600,
      // 加入账本后庆祝多久再进首页。
      joinNavigateDelay: 1300,
    },
  },
  typography: {
    fontFamily: typographyFontFamilies,
    serifFontFamily: typographyFontFamilies.brand,
    style: typographyStyles,
  },
  shadow: {
    card: "0 12px 32px rgba(61, 46, 34, 0.08)",
    dialog: "0 24px 64px rgba(61, 46, 34, 0.16)",
    headerButton:
      "0 1px 2px rgba(61, 46, 34, 0.06), 0 4px 12px rgba(61, 46, 34, 0.06)",
  },
  spacing: {
    page: {
      mobile: 2,
      desktop: 3,
    },
    card: 2,
    // 一张张卡片排成的列表（账户、分类、商家、账本等）卡片之间的间距。
    listItemGap: 0.5,
    // 行里的小图标按钮（铅笔、拖动把手等）至少这么大的可点范围（px），图标本身不变大。
    touchTarget: 44,
  },
} as const;

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: designTokens.color.brand.main,
      light: designTokens.color.brand.light,
      dark: designTokens.color.brand.dark,
      contrastText: "#fff",
    },
    background: {
      default: designTokens.color.background.app,
      paper: designTokens.color.background.paper,
    },
    text: {
      primary: designTokens.color.text.primary,
      secondary: designTokens.color.text.secondary,
    },
    divider: designTokens.color.border.subtle,
  },
  typography: {
    fontFamily,
    h1: {
      fontSize: "2rem",
      fontWeight: 700,
      letterSpacing: "-0.04em",
    },
    h2: {
      fontSize: "1.5rem",
      fontWeight: 700,
      letterSpacing: "-0.03em",
    },
    h3: {
      fontSize: "1.25rem",
      fontWeight: 700,
      letterSpacing: "-0.02em",
    },
    body1: {
      ...typographyStyles.bodyRelaxed,
    },
    body2: {
      ...typographyStyles.body,
    },
    button: {
      ...typographyStyles.button,
    },
    caption: {
      ...typographyStyles.chipBadge,
      fontSize: "0.75rem",
    },
  },
  spacing: 8,
  shape: {
    borderRadius: designTokens.radius.md,
  },
  shadows: [
    "none",
    "0 1px 2px rgba(61, 46, 34, 0.04)",
    "0 2px 8px rgba(61, 46, 34, 0.06)",
    designTokens.shadow.card,
    "0 16px 40px rgba(61, 46, 34, 0.1)",
    designTokens.shadow.dialog,
    "0 24px 72px rgba(61, 46, 34, 0.18)",
    "0 28px 80px rgba(61, 46, 34, 0.2)",
    "0 32px 88px rgba(61, 46, 34, 0.22)",
    "0 36px 96px rgba(61, 46, 34, 0.24)",
    "0 40px 104px rgba(61, 46, 34, 0.26)",
    "0 44px 112px rgba(61, 46, 34, 0.28)",
    "0 48px 120px rgba(61, 46, 34, 0.3)",
    "0 52px 128px rgba(61, 46, 34, 0.32)",
    "0 56px 136px rgba(61, 46, 34, 0.34)",
    "0 60px 144px rgba(61, 46, 34, 0.36)",
    "0 64px 152px rgba(61, 46, 34, 0.38)",
    "0 68px 160px rgba(61, 46, 34, 0.4)",
    "0 72px 168px rgba(61, 46, 34, 0.42)",
    "0 76px 176px rgba(61, 46, 34, 0.44)",
    "0 80px 184px rgba(61, 46, 34, 0.46)",
    "0 84px 192px rgba(61, 46, 34, 0.48)",
    "0 88px 200px rgba(61, 46, 34, 0.5)",
    "0 92px 208px rgba(61, 46, 34, 0.52)",
    "0 96px 216px rgba(61, 46, 34, 0.54)",
  ],
  zIndex: {
    modal: appZIndex.dialog,
    snackbar: appZIndex.snackbar,
    tooltip: appZIndex.tooltip,
  },
  components: {
    MuiCollapse: {
      styleOverrides: {
        root: {
          // 系统开启「减少动态效果」时不播放折叠动画；Collapse 以内联样式写入时长，需要 !important 覆盖。
          "@media (prefers-reduced-motion: reduce)": {
            transitionDuration: "0ms !important",
          },
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          background: "var(--user-theme-page-bg) fixed",
        },
        body: {
          background: "transparent",
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: `1px solid ${designTokens.color.border.subtle}`,
          borderRadius: designTokens.radius.lg,
          boxShadow: designTokens.shadow.card,
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: designTokens.radius.md,
          minHeight: designTokens.size.buttonMinHeight,
        },
        contained: {
          boxShadow: "none",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          ...typographyStyles.chipBadge,
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          ...typographyStyles.formLabel,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: "outlined",
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: designTokens.radius.md,
          backgroundColor: designTokens.color.background.paper,
          // Safari（含 iOS）在 Stack 等 flex 布局内渲染 outlined 输入框时，
          // 会错误计算 legend 的内在宽度，导致 notch 塌陷、label 被边框压住。
          // `-webkit-touch-callout` 仅 WebKit 支持，用于精确定位 Safari。
          "@supports (-webkit-touch-callout: none)": {
            "& .MuiOutlinedInput-notchedOutline legend": {
              visibility: "visible",
            },
          },
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        root: {
          zIndex: appZIndex.dropdown,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: designTokens.radius.lg,
          boxShadow: designTokens.shadow.dialog,
        },
        paperFullScreen: {
          borderRadius: 0,
          boxShadow: "none",
          paddingBottom: "var(--app-safe-area-inset-bottom)",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: {
          borderRadius: designTokens.radius.lg,
        },
      },
    },
  },
});
