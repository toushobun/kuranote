import { appLocales, isEnabledLocale, type AppLocale } from "i18n/locales";

/** 选择抽屉每行显示数量；数据库 app_user.*_picker_columns 的 check 约束与此保持一致。 */
export const pickerColumnOptions = [3, 4, 5, 6] as const;
export type PickerColumns = (typeof pickerColumnOptions)[number];
export const defaultPickerColumns = 4 satisfies PickerColumns;

function isPickerColumns(value: unknown): value is PickerColumns {
  return pickerColumnOptions.some((option) => option === value);
}

export function resolvePickerColumns(value: unknown): PickerColumns {
  return isPickerColumns(value) ? value : defaultPickerColumns;
}

/**
 * 选择抽屉顶部「常用商家」「推荐账户」最多显示几个；
 * 数据库 app_user.frequent_merchant_count / recommended_account_count 的 check 约束与此保持一致。
 */
export const pickerFrequentCountRange = { min: 3, max: 24 } as const;
export const defaultFrequentMerchantCount = 8;
export const defaultRecommendedAccountCount = 3;

export function isPickerFrequentCount(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= pickerFrequentCountRange.min &&
    value <= pickerFrequentCountRange.max
  );
}

export function resolvePickerFrequentCount(
  value: unknown,
  fallback: number,
): number {
  return isPickerFrequentCount(value) ? value : fallback;
}

/** 选择抽屉的显示偏好（每行数量、常用/推荐数量），存在 app_user，跨设备共用。 */
export type PickerPreferences = {
  merchantPickerColumns: PickerColumns;
  categoryPickerColumns: PickerColumns;
  accountPickerColumns: PickerColumns;
  frequentMerchantCount: number;
  recommendedAccountCount: number;
};

export const defaultPickerPreferences: PickerPreferences = {
  merchantPickerColumns: defaultPickerColumns,
  categoryPickerColumns: defaultPickerColumns,
  accountPickerColumns: defaultPickerColumns,
  frequentMerchantCount: defaultFrequentMerchantCount,
  recommendedAccountCount: defaultRecommendedAccountCount,
};

/** app_user 里选择抽屉偏好相关的列（select 时一起读）。 */
export const pickerPreferenceColumns =
  "merchant_picker_columns, category_picker_columns, account_picker_columns, frequent_merchant_count, recommended_account_count";

export function resolvePickerPreferences(row: {
  merchant_picker_columns?: unknown;
  category_picker_columns?: unknown;
  account_picker_columns?: unknown;
  frequent_merchant_count?: unknown;
  recommended_account_count?: unknown;
}): PickerPreferences {
  return {
    merchantPickerColumns: resolvePickerColumns(row.merchant_picker_columns),
    categoryPickerColumns: resolvePickerColumns(row.category_picker_columns),
    accountPickerColumns: resolvePickerColumns(row.account_picker_columns),
    frequentMerchantCount: resolvePickerFrequentCount(
      row.frequent_merchant_count,
      defaultFrequentMerchantCount,
    ),
    recommendedAccountCount: resolvePickerFrequentCount(
      row.recommended_account_count,
      defaultRecommendedAccountCount,
    ),
  };
}

/** 首页问候语可显示节日的国家；数据库 app_user.home_greeting_holiday_countries 的 check 约束与此保持一致。 */
export const homeGreetingHolidayCountries = ["CN", "JP", "US"] as const;
export type HomeGreetingHolidayCountry =
  (typeof homeGreetingHolidayCountries)[number];

/** 读到脏值时只保留认识的国家，并按固定顺序排列。 */
export function resolveHomeGreetingHolidayCountries(
  value: unknown,
): HomeGreetingHolidayCountry[] {
  if (!Array.isArray(value)) return [];
  return homeGreetingHolidayCountries.filter((country) =>
    value.includes(country),
  );
}

export const userStatuses = ["active", "disabled"] as const;

export const transactionColorSchemes = [
  "expense_red_income_green",
  "expense_green_income_red",
] as const;

/** 用户主题 key 的唯一权威定义；数据库 app_user.theme_key 的 check 约束与此保持一致。 */
export const userThemeKeys = [
  "amberWarmth",
  "lavenderDream",
  "emeraldMorning",
  "sakuraStory",
  "deepSeaStarlight",
  "flameRed",
] as const;

export const defaultUserThemeKey = "amberWarmth" satisfies UserThemeKey;

export const defaultTransactionColorScheme =
  "expense_green_income_red" satisfies TransactionColorScheme;

export type UserStatus = (typeof userStatuses)[number];
export type TransactionColorScheme = (typeof transactionColorSchemes)[number];
export type UserThemeKey = (typeof userThemeKeys)[number];

export function isTransactionColorScheme(
  value: unknown,
): value is TransactionColorScheme {
  return transactionColorSchemes.some((scheme) => scheme === value);
}

export function resolveTransactionColorScheme(value: unknown): {
  isFallback: boolean;
  value: TransactionColorScheme;
} {
  return isTransactionColorScheme(value)
    ? { isFallback: false, value }
    : { isFallback: true, value: defaultTransactionColorScheme };
}

export function isUserThemeKey(value: unknown): value is UserThemeKey {
  return userThemeKeys.some((key) => key === value);
}

export function resolveUserThemeKey(value: unknown): {
  isFallback: boolean;
  value: UserThemeKey;
} {
  return isUserThemeKey(value)
    ? { isFallback: false, value }
    : { isFallback: true, value: defaultUserThemeKey };
}

/** 没选过语言（null）时跟随浏览器语言；脏值也按没选过处理。 */
export function resolveUserLocale(value: unknown): AppLocale | null {
  return isEnabledLocale(value, appLocales) ? value : null;
}

export type UserProfile = PickerPreferences & {
  avatarUrl: string | null;
  displayName: string;
  email: string | null;
  id: string;
  status: UserStatus;
  themeKey: UserThemeKey;
  transactionColorScheme: TransactionColorScheme;
  locale: AppLocale | null;
  homeGreetingEnabled: boolean;
  homeGreetingHolidayCountries: HomeGreetingHolidayCountry[];
};
