export const pickerColumnOptions = [3, 4] as const;
export type PickerColumns = (typeof pickerColumnOptions)[number];
export const defaultPickerColumns = 4 satisfies PickerColumns;

export function resolvePickerColumns(value: unknown): PickerColumns {
  return value === 3 ? 3 : defaultPickerColumns;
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

export type UserProfile = {
  avatarUrl: string | null;
  displayName: string;
  email: string | null;
  id: string;
  status: UserStatus;
  themeKey: UserThemeKey;
  transactionColorScheme: TransactionColorScheme;
  merchantPickerColumns: PickerColumns;
  categoryPickerColumns: PickerColumns;
  accountPickerColumns: PickerColumns;
  homeGreetingEnabled: boolean;
  homeGreetingHolidayCountries: HomeGreetingHolidayCountry[];
};
