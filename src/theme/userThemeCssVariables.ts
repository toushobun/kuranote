import {
  defaultUserThemeKey,
  type KuraThemeToken,
  type UserThemeKey,
  userThemeTokens,
} from "./userThemeTokens";
import {
  defaultTransactionColorScheme,
  type TransactionColorScheme,
} from "internal/user";

const dashboardHeroCatAssets = {
  amberWarmth: "/assets/kura-illustrations/dashboard-hero-cat-amber-warmth.png",
  lavenderDream:
    "/assets/kura-illustrations/dashboard-hero-cat-lavender-dream.png",
  emeraldMorning:
    "/assets/kura-illustrations/dashboard-hero-cat-emerald-morning.png",
  sakuraStory: "/assets/kura-illustrations/dashboard-hero-cat-sakura-story.png",
  deepSeaStarlight:
    "/assets/kura-illustrations/dashboard-hero-cat-deep-sea-starlight.png",
  flameRed: "/assets/kura-illustrations/dashboard-hero-cat-flame-red.png",
} satisfies Record<UserThemeKey, string>;

const dashboardRecentEmptyAssets = {
  amberWarmth:
    "/assets/kura-dashboard-recent/recent_illustration_amber_warmth.png",
  lavenderDream:
    "/assets/kura-dashboard-recent/recent_illustration_lavender_dream.png",
  emeraldMorning:
    "/assets/kura-dashboard-recent/recent_illustration_emerald_morning.png",
  sakuraStory:
    "/assets/kura-dashboard-recent/recent_illustration_sakura_story.png",
  deepSeaStarlight:
    "/assets/kura-dashboard-recent/recent_illustration_deep_sea.png",
  flameRed:
    "/assets/kura-dashboard-recent/recent_illustration_crimson_flame.png",
} satisfies Record<UserThemeKey, string>;

const dashboardAccountEmptyAssets = {
  amberWarmth:
    "/assets/kura-dashboard-account/dashboard_account_empty_amber_warmth.png",
  lavenderDream:
    "/assets/kura-dashboard-account/dashboard_account_empty_lavender_dream.png",
  emeraldMorning:
    "/assets/kura-dashboard-account/dashboard_account_empty_emerald_morning.png",
  sakuraStory:
    "/assets/kura-dashboard-account/dashboard_account_empty_sakura_story.png",
  deepSeaStarlight:
    "/assets/kura-dashboard-account/dashboard_account_empty_deep_sea.png",
  flameRed:
    "/assets/kura-dashboard-account/dashboard_account_empty_crimson_flame.png",
} satisfies Record<UserThemeKey, string>;

function createPageBackground(token: KuraThemeToken) {
  const { pageGradientFrom, pageGradientTo } = token.palette;

  return `linear-gradient(180deg, ${pageGradientFrom} 0%, ${pageGradientTo} 100%)`;
}

function createTitleGradient(token: KuraThemeToken) {
  const { accentDeep, accent, accentLight } = token.palette;

  return `linear-gradient(120deg, ${accentDeep}, ${accent}, ${accentLight})`;
}

function createSemanticGradient(background: string, color: string) {
  return `linear-gradient(90deg, ${background}, ${color})`;
}

function createDashboardHeroImage(themeKey: UserThemeKey) {
  return `url("${dashboardHeroCatAssets[themeKey]}")`;
}

function createDashboardRecentEmptyImage(themeKey: UserThemeKey) {
  return `url("${dashboardRecentEmptyAssets[themeKey]}")`;
}

function createDashboardAccountEmptyImage(themeKey: UserThemeKey) {
  return `url("${dashboardAccountEmptyAssets[themeKey]}")`;
}

export function getUserThemeCssVariables(
  themeKey: UserThemeKey,
  transactionColorScheme: TransactionColorScheme = defaultTransactionColorScheme,
) {
  const token = userThemeTokens[themeKey];
  const { palette, semantic, component } = token;
  const isExpenseRed = transactionColorScheme === "expense_red_income_green";
  const income = isExpenseRed ? semantic.income : semantic.expense;
  const incomeBg = isExpenseRed ? semantic.incomeBg : semantic.expenseBg;
  const expense = isExpenseRed ? semantic.expense : semantic.income;
  const expenseBg = isExpenseRed ? semantic.expenseBg : semantic.incomeBg;

  return {
    "--user-theme-page-bg": createPageBackground(token),
    "--user-theme-dashboard-hero-image": createDashboardHeroImage(themeKey),
    "--user-theme-dashboard-recent-empty-image":
      createDashboardRecentEmptyImage(themeKey),
    "--user-theme-dashboard-account-empty-image":
      createDashboardAccountEmptyImage(themeKey),
    "--user-theme-switcher-gradient": component.buttonPrimaryBg,
    "--user-theme-status-text": palette.textMuted,
    "--user-theme-title-gradient": createTitleGradient(token),
    "--user-theme-subtitle-text": palette.textMuted,
    "--user-theme-avatar-bg": component.iconBadgeBg,
    "--user-theme-avatar-color": component.iconBadgeText,
    "--user-theme-badge-bg": component.buttonSecondaryBg,
    "--user-theme-badge-color": component.buttonSecondaryText,
    "--user-theme-balance-text": palette.text,
    "--user-theme-section-text": palette.textMuted,
    "--user-theme-action-text": palette.accent,
    "--user-theme-accent-pale": palette.accentPale,
    "--user-theme-budget-bar-1": createSemanticGradient(expenseBg, expense),
    "--user-theme-budget-bar-2": createSemanticGradient(
      semantic.transferBg,
      semantic.transfer,
    ),
    "--user-theme-budget-bar-3": createSemanticGradient(incomeBg, income),
    "--user-theme-income-bg": incomeBg,
    "--user-theme-income-amount": income,
    "--user-theme-feedback-error-bg": semantic.expenseBg,
    "--user-theme-feedback-error-text": semantic.expense,
    "--user-theme-feedback-success-bg": semantic.successBg,
    "--user-theme-feedback-success-text": semantic.success,
    "--user-theme-transfer-bg": semantic.transferBg,
    "--user-theme-negative-bg": expenseBg,
    "--user-theme-negative-amount": expense,
    "--user-theme-secondary-text": palette.textMuted,
    "--user-theme-stat-value-1": palette.accentDeep,
    "--user-theme-stat-value-2": palette.accent,
    "--user-theme-bottom-nav-active": palette.accent,
    "--user-theme-bottom-nav-active-bg": palette.accentPale,
    "--user-theme-bottom-nav-inactive": palette.textFaint,
    "--user-theme-fab-bg": component.buttonPrimaryBg,
    "--user-theme-fab-shadow": palette.shadow,
    "--user-theme-fab-text": component.buttonPrimaryText,
    "--user-theme-card-bg": palette.card,
    "--user-theme-card-border": palette.border,
    "--user-theme-card-shadow": `0 3px 18px ${palette.shadow}`,
    "--user-theme-nav-bg": palette.cardElevated,
    "--user-theme-nav-border": palette.border,
    "--user-theme-segment-bg": component.segmentBg,
    "--user-theme-segment-selected-bg": component.segmentSelectedBg,
    "--user-theme-segment-selected-text": component.segmentSelectedText,
    "--user-theme-segment-text": palette.textMuted,
    "--user-theme-icon-badge-bg": component.iconBadgeBg,
    "--user-theme-icon-badge-color": component.iconBadgeText,
    "--user-theme-receipt-bg": component.receiptBg,
    "--user-theme-receipt-tear-bg": component.receiptTearBg,
    "--user-theme-receipt-border": palette.border,
    "--user-theme-receipt-text": palette.text,
    "--user-theme-receipt-muted-text": palette.textMuted,
    "--user-theme-field-card-selected-bg": palette.accentPale,
    "--user-theme-field-card-selected-border": palette.accent,
    "--user-theme-field-card-text": palette.text,
    "--user-theme-filter-summary-bg": palette.page,
    "--user-theme-business-pending-bg": semantic.warningBg,
    "--user-theme-business-pending-text": semantic.warning,
    "--user-theme-business-refund-bg": semantic.transferBg,
    "--user-theme-business-refund-text": semantic.transfer,
    "--user-theme-business-completed-bg": semantic.successBg,
    "--user-theme-business-completed-text": semantic.success,
    "--user-theme-business-surplus-bg": semantic.neutralBg,
    "--user-theme-business-surplus-text": semantic.neutral,
    "--user-theme-tx-name": palette.text,
    "--user-theme-tx-meta": palette.textMuted,
    "--user-theme-tx-summary-bg": palette.surfaceAlt,
    "--user-theme-tx-nav-bg": palette.surfaceAlt,
    "--user-theme-tx-avatar-bg": component.iconBadgeBg,
    "--user-theme-tx-accent": palette.accent,
    "--user-theme-tx-border": palette.border,
    "--user-theme-tx-page-bg": `color-mix(in srgb, #ffffff 97%, ${palette.accent} 3%)`,
  } as const;
}

export function getUserThemeCssRule(
  themeKey: UserThemeKey,
  transactionColorScheme: TransactionColorScheme = defaultTransactionColorScheme,
) {
  const variables = getUserThemeCssVariables(themeKey, transactionColorScheme);
  const declarations = Object.entries(variables)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join("\n");

  return `:root {\n${declarations}\n}`;
}

export const defaultUserThemeCssVariables =
  getUserThemeCssVariables(defaultUserThemeKey);
