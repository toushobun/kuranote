import { z } from "@hono/zod-openapi";

import { appLocales } from "i18n/locales";
import {
  temporaryMemoFileMimeTypes,
  temporaryMemoLimits,
} from "config/temporaryMemo";

import {
  homeGreetingHolidayCountries,
  pickerColumnOptions,
  pickerFrequentCountRange,
  transactionColorSchemes,
  userStatuses,
  userThemeKeys,
} from "internal/user/entity/userProfile";
import {
  avatarMaxFileSize,
  avatarMimeTypes,
  displayNameMaxLength,
  userErrorMessages,
  type AvatarMimeType,
} from "internal/user/errors";

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const httpsUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(isHttpsUrl, {
    error: () => userErrorMessages.avatarUrlHttpsRequired,
  });
const transactionColorSchemeSchema = z.enum(transactionColorSchemes, {
  error: () => userErrorMessages.transactionColorSchemeInvalid,
});
const localeSchema = z.enum(appLocales, {
  error: () => userErrorMessages.localeInvalid,
});
const themeKeySchema = z.enum(userThemeKeys, {
  error: () => userErrorMessages.themeKeyInvalid,
});

const pickerColumnsSchema = z.literal([...pickerColumnOptions], {
  error: () => userErrorMessages.pickerColumnsInvalid,
});
const pickerFrequentCountSchema = z
  .number({ error: () => userErrorMessages.pickerFrequentCountInvalid })
  .int({ error: () => userErrorMessages.pickerFrequentCountInvalid })
  .min(pickerFrequentCountRange.min, {
    error: () => userErrorMessages.pickerFrequentCountInvalid,
  })
  .max(pickerFrequentCountRange.max, {
    error: () => userErrorMessages.pickerFrequentCountInvalid,
  });

export const updateUserProfileRequestSchema = z
  .object({
    avatarUrl: httpsUrlSchema.nullable().optional(),
    displayName: z.string().trim().min(1).max(100).optional(),
    themeKey: themeKeySchema.optional(),
    transactionColorScheme: transactionColorSchemeSchema.optional(),
    locale: localeSchema.optional(),
    merchantPickerColumns: pickerColumnsSchema.optional(),
    categoryPickerColumns: pickerColumnsSchema.optional(),
    accountPickerColumns: pickerColumnsSchema.optional(),
    frequentMerchantCount: pickerFrequentCountSchema.optional(),
    recommendedAccountCount: pickerFrequentCountSchema.optional(),
    homeGreetingEnabled: z.boolean().optional(),
    homeGreetingHolidayCountries: z
      .array(z.enum(homeGreetingHolidayCountries))
      .max(homeGreetingHolidayCountries.length)
      .optional(),
  })
  .refine(
    (input) =>
      input.avatarUrl !== undefined ||
      input.displayName !== undefined ||
      input.themeKey !== undefined ||
      input.transactionColorScheme !== undefined ||
      input.locale !== undefined ||
      input.merchantPickerColumns !== undefined ||
      input.categoryPickerColumns !== undefined ||
      input.accountPickerColumns !== undefined ||
      input.frequentMerchantCount !== undefined ||
      input.recommendedAccountCount !== undefined ||
      input.homeGreetingEnabled !== undefined ||
      input.homeGreetingHolidayCountries !== undefined,
    { error: () => userErrorMessages.profileUpdateRequired },
  );

export const userProfileResponseSchema = z.object({
  avatarUrl: httpsUrlSchema.nullable(),
  displayName: z.string().min(1).max(100),
  email: z.string().email().nullable(),
  id: z.string().uuid(),
  status: z.enum(userStatuses),
  themeKey: themeKeySchema,
  transactionColorScheme: transactionColorSchemeSchema,
  locale: localeSchema.nullable(),
  merchantPickerColumns: pickerColumnsSchema,
  categoryPickerColumns: pickerColumnsSchema,
  accountPickerColumns: pickerColumnsSchema,
  frequentMerchantCount: pickerFrequentCountSchema,
  recommendedAccountCount: pickerFrequentCountSchema,
  homeGreetingEnabled: z.boolean(),
  homeGreetingHolidayCountries: z.array(z.enum(homeGreetingHolidayCountries)),
});

const pickerColumnsFieldByPicker = {
  account: "accountPickerColumns",
  category: "categoryPickerColumns",
  merchant: "merchantPickerColumns",
} as const;

/** 只有商家、账户抽屉有顶部「常用」「推荐」段。 */
const pickerFrequentCountFieldByPicker = {
  account: "recommendedAccountCount",
  merchant: "frequentMerchantCount",
} as const;

/**
 * 选择抽屉设置菜单的表单：picker + columns（每行显示数量）
 * 或 picker + frequentCount（常用/推荐显示数量）二选一。
 */
export function parsePickerColumnsForm(formData: FormData) {
  const picker = z
    .enum(["merchant", "category", "account"])
    .safeParse(formData.get("picker"));
  const columns = formData.get("columns");
  const frequentCount = formData.get("frequentCount");

  if (picker.success && columns !== null && frequentCount === null) {
    const parsed = pickerColumnsSchema.safeParse(Number(columns));
    if (parsed.success) {
      return {
        ok: true as const,
        value: { [pickerColumnsFieldByPicker[picker.data]]: parsed.data },
      };
    }
    return {
      error: userErrorMessages.pickerColumnsInvalid,
      ok: false as const,
    };
  }

  if (
    picker.success &&
    picker.data !== "category" &&
    frequentCount !== null &&
    columns === null
  ) {
    const parsed = pickerFrequentCountSchema.safeParse(Number(frequentCount));
    if (parsed.success) {
      return {
        ok: true as const,
        value: {
          [pickerFrequentCountFieldByPicker[picker.data]]: parsed.data,
        },
      };
    }
    return {
      error: userErrorMessages.pickerFrequentCountInvalid,
      ok: false as const,
    };
  }

  return { error: userErrorMessages.pickerColumnsInvalid, ok: false as const };
}

export function parseTransactionColorSchemeForm(formData: FormData) {
  const result = z
    .object({
      transactionColorScheme: transactionColorSchemeSchema,
    })
    .safeParse({
      transactionColorScheme: formData.get("transactionColorScheme"),
    });

  if (!result.success) {
    return {
      error:
        result.error.issues[0]?.message ??
        userErrorMessages.transactionColorSchemeInvalid,
      ok: false as const,
    };
  }

  return { ok: true as const, value: result.data };
}

export function parseLocaleForm(formData: FormData) {
  const result = z
    .object({ locale: localeSchema })
    .safeParse({ locale: formData.get("locale") });

  if (!result.success) {
    return {
      error: result.error.issues[0]?.message ?? userErrorMessages.localeInvalid,
      ok: false as const,
    };
  }

  return { ok: true as const, value: result.data };
}

export function parseThemeKeyForm(formData: FormData) {
  const result = z
    .object({ themeKey: themeKeySchema })
    .safeParse({ themeKey: formData.get("themeKey") });

  if (!result.success) {
    return {
      error:
        result.error.issues[0]?.message ?? userErrorMessages.themeKeyInvalid,
      ok: false as const,
    };
  }

  return { ok: true as const, value: result.data };
}

const updateDisplayNameFormSchema = z.object({
  displayName: z
    .string({ error: () => userErrorMessages.displayNameRequired })
    .trim()
    .min(1, { error: () => userErrorMessages.displayNameRequired })
    .max(displayNameMaxLength, {
      error: () => userErrorMessages.displayNameTooLong,
    }),
  syncLedgerIds: z
    .array(
      z
        .string()
        .uuid({ error: () => userErrorMessages.displayNameLedgerInvalid }),
    )
    .max(100, { error: () => userErrorMessages.displayNameLedgerInvalid }),
});

export function parseUpdateDisplayNameForm(formData: FormData) {
  const result = updateDisplayNameFormSchema.safeParse({
    displayName: formData.get("displayName") ?? undefined,
    syncLedgerIds: formData.getAll("syncLedgerIds"),
  });

  if (!result.success) {
    return {
      error:
        result.error.issues[0]?.message ??
        userErrorMessages.displayNameUpdateFailed,
      ok: false as const,
    };
  }

  return { ok: true as const, value: result.data };
}

function isAvatarMimeType(value: string): value is AvatarMimeType {
  return (avatarMimeTypes as readonly string[]).includes(value);
}

/** 浏览器已压缩，服务端仍重新校验文件是否存在、类型与大小。 */
export function parseUpdateAvatarForm(formData: FormData) {
  const file = formData.get("avatar");

  if (!(file instanceof Blob) || file.size === 0) {
    return { error: userErrorMessages.avatarFileRequired, ok: false as const };
  }
  if (!isAvatarMimeType(file.type)) {
    return {
      error: userErrorMessages.avatarFileTypeUnsupported,
      ok: false as const,
    };
  }
  if (file.size > avatarMaxFileSize) {
    return { error: userErrorMessages.avatarFileTooLarge, ok: false as const };
  }

  return { ok: true as const, value: { contentType: file.type, file } };
}

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    status: z.number(),
  }),
});

export const saveTemporaryMemoRequestSchema = z.object({
  content: z.string().max(temporaryMemoLimits.contentMaxLength),
});

export const temporaryMemoFileUploadRequestSchema = z.object({
  byteSize: z.number().int().min(1).max(temporaryMemoLimits.fileMaxBytes),
  contentType: z.enum(temporaryMemoFileMimeTypes),
  fileName: z.string().trim().min(1).max(temporaryMemoLimits.fileNameMaxLength),
});

export const temporaryMemoFileParamsSchema = z.object({
  fileId: z.string().uuid(),
});

/** 首页问候语设置：启用开关与节日国家一起提交，国家按固定顺序去重。 */
export function parseHomeGreetingSettingsForm(formData: FormData) {
  const result = z
    .object({
      enabled: z.enum(["true", "false"]),
      holidayCountries: z.array(z.enum(homeGreetingHolidayCountries)),
    })
    .safeParse({
      enabled: formData.get("enabled"),
      holidayCountries: formData.getAll("holidayCountries"),
    });

  if (!result.success) {
    return {
      error: userErrorMessages.homeGreetingSettingsInvalid,
      ok: false as const,
    };
  }

  return {
    ok: true as const,
    value: {
      homeGreetingEnabled: result.data.enabled === "true",
      homeGreetingHolidayCountries: homeGreetingHolidayCountries.filter(
        (country) => result.data.holidayCountries.includes(country),
      ),
    },
  };
}
