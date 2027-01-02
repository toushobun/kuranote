// 日语界面优先用日文字体：iPhone 上 PingFang SC 的假名是中文字形、最粗只到 Semibold，
// 标题 900 会被合成加粗显得发糊；Hiragino Sans 有 W0～W9。由 <html lang> 切换（见 localeFontFamilyCss）。
const sansCjkFamilies = [
  '"Noto Sans SC"',
  '"PingFang SC"',
  '"Hiragino Sans GB"',
  '"Microsoft YaHei"',
].join(",");
const sansCjk = `var(--locale-sans-cjk-fonts, ${sansCjkFamilies})`;

export const localeFontFamilyCss = `html:lang(ja){--locale-sans-cjk-fonts:"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic","Meiryo",${sansCjkFamilies};}`;

export const typographyFontFamilies = {
  brand: [
    '"LXGW WenKai"',
    '"\u971e\u9e5c\u6587\u6977"',
    '"Klee One"',
    '"Noto Serif SC"',
    "serif",
  ].join(","),
  body: [sansCjk, "sans-serif"].join(","),
  // 首页问候语：站酷快乐体子集（只含问候语用字，见 scripts/greeting-font），缺字回退正文字体。
  greeting: ['"KuraGreeting"', sansCjk, "sans-serif"].join(","),
  number: ['"Nunito"', sansCjk, "sans-serif"].join(","),
} as const;

export const typographyStyles = {
  pageTitle: {
    fontFamily: typographyFontFamilies.brand,
    fontWeight: 700,
    letterSpacing: "0.02em",
    lineHeight: 1.3,
  },
  cardTitle: {
    fontFamily: typographyFontFamilies.body,
    fontWeight: 700,
    letterSpacing: "0.01em",
    lineHeight: 1.35,
  },
  body: {
    fontFamily: typographyFontFamilies.body,
    fontWeight: 400,
    letterSpacing: "0.01em",
    lineHeight: 1.6,
  },
  bodyRelaxed: {
    fontFamily: typographyFontFamilies.body,
    fontWeight: 400,
    letterSpacing: "0.01em",
    lineHeight: 1.7,
  },
  formLabel: {
    fontFamily: typographyFontFamilies.body,
    fontWeight: 500,
    letterSpacing: "0.01em",
    lineHeight: 1.4,
  },
  button: {
    fontFamily: typographyFontFamilies.body,
    fontWeight: 700,
    letterSpacing: "0.03em",
    lineHeight: 1.2,
    textTransform: "none" as const,
  },
  amount: {
    fontFamily: typographyFontFamilies.number,
    fontVariantNumeric: "tabular-nums" as const,
    fontWeight: 800,
    letterSpacing: 0,
    lineHeight: 1.15,
  },
  chipBadge: {
    fontFamily: typographyFontFamilies.body,
    fontWeight: 600,
    letterSpacing: "0.01em",
    lineHeight: 1.2,
  },
  listText: {
    fontFamily: typographyFontFamilies.body,
    fontWeight: 500,
    letterSpacing: "0.01em",
    lineHeight: 1.4,
  },
} as const;
