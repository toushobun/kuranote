"use server";

import { createRequestContainer } from "internal/container";
import {
  createErrorState,
  createSuccessState,
} from "internal/shared/adapter/next/actionState";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { AppError } from "internal/shared/errors/appError";
import {
  revalidateHomeGreetingSettingsMutation,
  revalidateTransactionColorSchemeMutation,
  revalidateUserProfileMutation,
} from "internal/user/adapter/next/revalidate";
import { userErrorMessages } from "internal/user/errors";
import {
  parseHomeGreetingSettingsForm,
  parseLocaleForm,
  parsePickerColumnsForm,
  parseThemeKeyForm,
  parseTransactionColorSchemeForm,
  parseUpdateAvatarForm,
  parseUpdateDisplayNameForm,
} from "internal/user/schema";
import type {
  AvatarActionState,
  DisplayNameActionState,
  HomeGreetingSettingsActionState,
  LocaleActionState,
  PickerColumnsActionState,
  ThemeKeyActionState,
  TransactionColorSchemeActionState,
} from "types/user";
import { translate } from "i18n/translate";

/**
 * 主题由客户端乐观更新，界面状态已在 UserThemeProvider 中保持一致，
 * 这里不 revalidate，避免重新渲染 protected layout 时把旧值回灌到正在切换的主题。
 */
export async function updateThemeKey(
  _previousState: ThemeKeyActionState,
  formData: FormData,
): Promise<ThemeKeyActionState> {
  const parsed = parseThemeKeyForm(formData);

  if (!parsed.ok) {
    return createErrorState(parsed.error);
  }

  try {
    const dependencies = await createServerRequestDependencies();
    const profile = await createRequestContainer(
      dependencies,
    ).user.service.updateCurrentProfile(parsed.value);

    return { themeKey: profile.themeKey };
  } catch (error) {
    if (error instanceof AppError) {
      return createErrorState(error.message);
    }

    console.error("[user] theme key action failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return createErrorState(userErrorMessages.themeKeyUpdateFailed);
  }
}

/**
 * 语言写进账号后，由客户端写 cookie 并整页重新加载（#1148），
 * 这里不 revalidate：重新加载会用新语言重新渲染所有页面。
 */
export async function updateLocale(
  _previousState: LocaleActionState,
  formData: FormData,
): Promise<LocaleActionState> {
  const parsed = parseLocaleForm(formData);
  if (!parsed.ok) return createErrorState(parsed.error);

  try {
    const dependencies = await createServerRequestDependencies();
    const profile = await createRequestContainer(
      dependencies,
    ).user.service.updateCurrentProfile(parsed.value);
    return profile.locale ? { locale: profile.locale } : {};
  } catch (error) {
    if (error instanceof AppError) return createErrorState(error.message);
    console.error("[user] locale action failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return createErrorState(userErrorMessages.localeUpdateFailed);
  }
}

/** 选择器每行数量、常用数量由客户端立即更新，避免刷新布局回灌旧值。 */
export async function updatePickerColumns(
  _previousState: PickerColumnsActionState,
  formData: FormData,
): Promise<PickerColumnsActionState> {
  const parsed = parsePickerColumnsForm(formData);
  if (!parsed.ok) return createErrorState(parsed.error);

  try {
    const dependencies = await createServerRequestDependencies();
    await createRequestContainer(
      dependencies,
    ).user.service.updateCurrentProfile(parsed.value);
    return createSuccessState(translate("actionSuccess.pickerColumnsSaved"));
  } catch (error) {
    if (error instanceof AppError) return createErrorState(error.message);
    console.error("[user] picker columns action failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return createErrorState(userErrorMessages.pickerColumnsUpdateFailed);
  }
}

export async function updateTransactionColorScheme(
  _previousState: TransactionColorSchemeActionState,
  formData: FormData,
): Promise<TransactionColorSchemeActionState> {
  const parsed = parseTransactionColorSchemeForm(formData);

  if (!parsed.ok) {
    return createErrorState(parsed.error);
  }

  try {
    const dependencies = await createServerRequestDependencies();
    const profile = await createRequestContainer(
      dependencies,
    ).user.service.updateCurrentProfile(parsed.value);

    revalidateTransactionColorSchemeMutation();

    return {
      success: translate("actionSuccess.transactionColorSchemeSaved"),
      transactionColorScheme: profile.transactionColorScheme,
    };
  } catch (error) {
    if (error instanceof AppError) {
      return createErrorState(error.message);
    }

    console.error(
      "[user] transaction color scheme action failed unexpectedly",
      {
        errorName: error instanceof Error ? error.name : "unknown",
      },
    );
    return createErrorState(
      userErrorMessages.transactionColorSchemeUpdateFailed,
    );
  }
}

/** 问候语设置由客户端立即更新，失败时界面回滚。 */
export async function updateHomeGreetingSettings(
  _previousState: HomeGreetingSettingsActionState,
  formData: FormData,
): Promise<HomeGreetingSettingsActionState> {
  const parsed = parseHomeGreetingSettingsForm(formData);
  if (!parsed.ok) return createErrorState(parsed.error);

  try {
    const dependencies = await createServerRequestDependencies();
    const profile = await createRequestContainer(
      dependencies,
    ).user.service.updateCurrentProfile(parsed.value);

    revalidateHomeGreetingSettingsMutation();

    return {
      settings: {
        enabled: profile.homeGreetingEnabled,
        holidayCountries: profile.homeGreetingHolidayCountries,
      },
    };
  } catch (error) {
    if (error instanceof AppError) return createErrorState(error.message);
    console.error("[user] home greeting settings action failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return createErrorState(userErrorMessages.homeGreetingSettingsUpdateFailed);
  }
}

export async function updateDisplayName(
  _previousState: DisplayNameActionState,
  formData: FormData,
): Promise<DisplayNameActionState> {
  const parsed = parseUpdateDisplayNameForm(formData);

  if (!parsed.ok) {
    return createErrorState(parsed.error);
  }

  try {
    const dependencies = await createServerRequestDependencies();
    await createRequestContainer(
      dependencies,
    ).user.service.updateCurrentDisplayName(parsed.value);

    revalidateUserProfileMutation();

    return createSuccessState(translate("actionSuccess.displayNameSaved"));
  } catch (error) {
    if (error instanceof AppError) {
      return createErrorState(error.message);
    }

    console.error("[user] display name action failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return createErrorState(userErrorMessages.displayNameUpdateFailed);
  }
}

export async function updateAvatar(
  _previousState: AvatarActionState,
  formData: FormData,
): Promise<AvatarActionState> {
  const parsed = parseUpdateAvatarForm(formData);

  if (!parsed.ok) {
    return createErrorState(parsed.error);
  }

  try {
    const dependencies = await createServerRequestDependencies();
    await createRequestContainer(dependencies).user.service.updateCurrentAvatar(
      parsed.value,
    );

    revalidateUserProfileMutation();

    return createSuccessState(translate("actionSuccess.avatarChanged"));
  } catch (error) {
    if (error instanceof AppError) {
      return createErrorState(error.message);
    }

    console.error("[user] avatar action failed unexpectedly", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return createErrorState(userErrorMessages.avatarUpdateFailed);
  }
}
