import type {
  HomeGreetingHolidayCountry,
  TransactionColorScheme,
  UserThemeKey,
} from "internal/user";
import type { AppLocale } from "i18n/locales";
import type { ActionState } from "types/actions";

export type PickerColumnsActionState = ActionState;
export type PickerColumnsAction = (
  previousState: PickerColumnsActionState,
  formData: FormData,
) => Promise<PickerColumnsActionState>;

export type TransactionColorSchemeActionState = ActionState & {
  transactionColorScheme?: TransactionColorScheme;
};

export type TransactionColorSchemeAction = (
  previousState: TransactionColorSchemeActionState,
  formData: FormData,
) => Promise<TransactionColorSchemeActionState>;

export type LocaleActionState = ActionState & {
  locale?: AppLocale;
};

export type LocaleAction = (
  previousState: LocaleActionState,
  formData: FormData,
) => Promise<LocaleActionState>;

export type ThemeKeyActionState = ActionState & {
  themeKey?: UserThemeKey;
};

export type ThemeKeyAction = (
  previousState: ThemeKeyActionState,
  formData: FormData,
) => Promise<ThemeKeyActionState>;

export type DisplayNameActionState = ActionState;

export type DisplayNameAction = (
  previousState: DisplayNameActionState,
  formData: FormData,
) => Promise<DisplayNameActionState>;

export type AvatarActionState = ActionState;

export type AvatarAction = (
  previousState: AvatarActionState,
  formData: FormData,
) => Promise<AvatarActionState>;

export type HomeGreetingSettings = {
  enabled: boolean;
  holidayCountries: HomeGreetingHolidayCountry[];
};

export type HomeGreetingSettingsActionState = ActionState & {
  settings?: HomeGreetingSettings;
};

export type HomeGreetingSettingsAction = (
  previousState: HomeGreetingSettingsActionState,
  formData: FormData,
) => Promise<HomeGreetingSettingsActionState>;
