import { z } from "@hono/zod-openapi";

import { batchIdsSchema } from "internal/shared/schema/batchIds";

import { merchantTagIconValues } from "config/merchantTagIcons";
import {
  merchantAliasMaxLength,
  merchantNameMaxLength,
  merchantNoteMaxLength,
} from "config/merchantLimits";
import {
  merchantErrorCodes,
  merchantErrorMessages,
  type MerchantValidationErrorCode,
} from "internal/merchant/errors";
import {
  invalid,
  parseOptionalTextField,
  parseRequiredUuidField,
  parseTextField,
  type ValidationResult,
  valid,
} from "internal/shared/schema/formValidation";
import { getFormText } from "utils/formData";
import { parseWebsiteUrl } from "utils/websiteIcons";

export const merchantTagNameMaxLength = 100;
export const merchantTagIconMaxLength = 32;
export const maxMerchantReorderCount = 200;

type MerchantBaseValues = {
  name: string;
  note: string | null;
  previewIconUrl: string | null;
  siteUrl: string | null;
  tagIds: string[];
};

export type CreateMerchantValues = MerchantBaseValues & {
  addedAliases: string[];
  preferredAlias: string | null;
};

export type UpdateMerchantValues = CreateMerchantValues & {
  merchantId: string;
  archivedAliasIds: string[];
};

export type ArchiveMerchantValues = {
  merchantId: string;
};

export type MergeMerchantsValues = {
  name: string;
  sourceMerchantId: string;
  targetMerchantId: string;
};

export type MergeMerchantIntoPresetValues = Omit<
  MergeMerchantsValues,
  "targetMerchantId"
> & { presetKey: string };

export type CreateMerchantTagValues = { icon: string; name: string };
export type UpdateMerchantTagValues = CreateMerchantTagValues & {
  tagId: string;
};
export type ArchiveMerchantTagValues = { tagId: string };
export type ReorderMerchantTagsValues = { tagIds: string[] };
export type FetchMerchantIconValues = {
  websiteUrl: string;
};

const previewIconUrlSchema = z.string().url().max(4096);

const merchantTagIdsSchema = z
  .array(z.string().uuid())
  .max(100)
  .refine((values) => new Set(values).size === values.length);

function parseMerchantTagIds(
  formData: FormData,
): ValidationResult<string[], typeof merchantErrorCodes.merchantTagInvalid> {
  const tagIds = formData
    .getAll("tagIds")
    .filter((value): value is string => typeof value === "string");
  const result = merchantTagIdsSchema.safeParse(tagIds);
  return result.success
    ? valid(result.data)
    : invalid(merchantErrorCodes.merchantTagInvalid);
}

function parseMerchantName(
  formData: FormData,
): ValidationResult<
  string,
  typeof merchantErrorCodes.nameRequired | typeof merchantErrorCodes.nameTooLong
> {
  return parseTextField(formData, "name", {
    maxLength: merchantNameMaxLength,
    maxLengthError: merchantErrorCodes.nameTooLong,
    requiredError: merchantErrorCodes.nameRequired,
  });
}

function parseMerchantSiteUrl(
  formData: FormData,
): ValidationResult<
  string | null,
  typeof merchantErrorCodes.websiteUrlInvalid
> {
  const siteUrl = parseWebsiteUrl(getFormText(formData, "websiteUrl"));

  return siteUrl === undefined
    ? invalid(merchantErrorCodes.websiteUrlInvalid)
    : valid(siteUrl ?? null);
}

function parseMerchantNote(
  formData: FormData,
): ValidationResult<string | null, typeof merchantErrorCodes.noteTooLong> {
  return parseOptionalTextField(
    formData,
    "note",
    merchantNoteMaxLength,
    merchantErrorCodes.noteTooLong,
  );
}

function parseMerchantValues(
  formData: FormData,
): ValidationResult<MerchantBaseValues, MerchantValidationErrorCode> {
  const nameResult = parseMerchantName(formData);
  if (!nameResult.ok) return nameResult;

  const siteUrlResult = parseMerchantSiteUrl(formData);
  if (!siteUrlResult.ok) return siteUrlResult;

  const noteResult = parseMerchantNote(formData);
  if (!noteResult.ok) return noteResult;

  const tagIdsResult = parseMerchantTagIds(formData);
  if (!tagIdsResult.ok) return tagIdsResult;

  const previewIconUrlValue = getFormText(formData, "previewIconUrl").trim();
  const previewIconUrlResult =
    previewIconUrlSchema.safeParse(previewIconUrlValue);

  return valid({
    name: nameResult.value,
    note: noteResult.value,
    previewIconUrl:
      previewIconUrlValue && previewIconUrlResult.success
        ? previewIconUrlResult.data
        : null,
    siteUrl: siteUrlResult.value,
    tagIds: tagIdsResult.value,
  });
}

export function validateCreateMerchantForm(
  formData: FormData,
): ValidationResult<CreateMerchantValues, MerchantValidationErrorCode> {
  const merchantValuesResult = parseMerchantValues(formData);
  if (!merchantValuesResult.ok) return merchantValuesResult;

  const aliasValuesResult = parseMerchantAliasValues(
    formData,
    merchantValuesResult.value.name,
  );
  if (!aliasValuesResult.ok) return aliasValuesResult;
  return valid({ ...merchantValuesResult.value, ...aliasValuesResult.value });
}

export function validateFetchMerchantIconForm(
  formData: FormData,
): ValidationResult<FetchMerchantIconValues, MerchantValidationErrorCode> {
  const websiteUrl = parseWebsiteUrl(getFormText(formData, "websiteUrl"));
  if (!websiteUrl) return invalid(merchantErrorCodes.websiteUrlInvalid);

  return valid({ websiteUrl });
}

function parseAliasList(
  formData: FormData,
  field: "addedAliases" | "archivedAliasIds",
  schema: typeof addedAliasesSchema | typeof archivedAliasIdsSchema,
): ValidationResult<string[], typeof merchantErrorCodes.aliasInvalid> {
  try {
    const parsed: unknown = JSON.parse(getFormText(formData, field));
    const result = schema.safeParse(parsed);
    return result.success
      ? valid(result.data)
      : invalid(merchantErrorCodes.aliasInvalid);
  } catch {
    return invalid(merchantErrorCodes.aliasInvalid);
  }
}

/** 新增与编辑共用：新加的别名不能与正式名重复，显示名长度在别名上限内。 */
function parseMerchantAliasValues(
  formData: FormData,
  name: string,
): ValidationResult<
  Pick<CreateMerchantValues, "addedAliases" | "preferredAlias">,
  | typeof merchantErrorCodes.aliasInvalid
  | typeof merchantErrorCodes.aliasTooLong
> {
  const addedAliasesResult = parseAliasList(
    formData,
    "addedAliases",
    addedAliasesSchema,
  );
  if (!addedAliasesResult.ok) return addedAliasesResult;
  const preferredValue = getFormText(formData, "preferredAlias").trim();
  if (preferredValue.length > merchantAliasMaxLength) {
    return invalid(merchantErrorCodes.aliasTooLong);
  }
  if (!aliasesDifferFromName(addedAliasesResult.value, name)) {
    return invalid(merchantErrorCodes.aliasInvalid);
  }
  return valid({
    addedAliases: addedAliasesResult.value,
    preferredAlias: preferredValue || null,
  });
}

function aliasesDifferFromName(aliases: string[], name: string) {
  const normalizedName = name.toLowerCase();
  return aliases.every((alias) => alias.toLowerCase() !== normalizedName);
}

export function validateUpdateMerchantForm(
  formData: FormData,
): ValidationResult<UpdateMerchantValues, MerchantValidationErrorCode> {
  const merchantIdResult = parseRequiredUuidField(
    formData,
    "merchantId",
    merchantErrorCodes.merchantInvalid,
  );
  if (!merchantIdResult.ok) return merchantIdResult;

  const merchantValuesResult = parseMerchantValues(formData);
  if (!merchantValuesResult.ok) return merchantValuesResult;

  const aliasValuesResult = parseMerchantAliasValues(
    formData,
    merchantValuesResult.value.name,
  );
  if (!aliasValuesResult.ok) return aliasValuesResult;
  const archivedAliasIdsResult = parseAliasList(
    formData,
    "archivedAliasIds",
    archivedAliasIdsSchema,
  );
  if (!archivedAliasIdsResult.ok) return archivedAliasIdsResult;
  return valid({
    merchantId: merchantIdResult.value,
    ...merchantValuesResult.value,
    ...aliasValuesResult.value,
    archivedAliasIds: archivedAliasIdsResult.value,
  });
}

export function validateArchiveMerchantForm(
  formData: FormData,
): ValidationResult<
  ArchiveMerchantValues,
  typeof merchantErrorCodes.merchantInvalid
> {
  const merchantIdResult = parseRequiredUuidField(
    formData,
    "merchantId",
    merchantErrorCodes.merchantInvalid,
  );
  return merchantIdResult.ok
    ? valid({ merchantId: merchantIdResult.value })
    : merchantIdResult;
}

/** 合并的被合并商家与合并后名称：合并到账本商家 / 预设商家共用。 */
function parseMergeSourceAndName(formData: FormData) {
  const source = parseRequiredUuidField(
    formData,
    "merchantId",
    merchantErrorCodes.merchantInvalid,
  );
  if (!source.ok) return source;
  const name = parseMerchantName(formData);
  if (!name.ok) return invalid(merchantErrorCodes.merchantMergeNameInvalid);
  return valid({ name: name.value, sourceMerchantId: source.value });
}

export function validateMergeMerchantsForm(
  formData: FormData,
): ValidationResult<
  MergeMerchantsValues,
  | typeof merchantErrorCodes.merchantInvalid
  | typeof merchantErrorCodes.merchantMergeInvalid
  | typeof merchantErrorCodes.merchantMergeNameInvalid
> {
  const base = parseMergeSourceAndName(formData);
  if (!base.ok) return base;
  const target = parseRequiredUuidField(
    formData,
    "targetMerchantId",
    merchantErrorCodes.merchantMergeInvalid,
  );
  if (!target.ok) return target;
  if (target.value === base.value.sourceMerchantId) {
    return invalid(merchantErrorCodes.merchantMergeInvalid);
  }
  return valid({ ...base.value, targetMerchantId: target.value });
}

const presetKeyPattern = /^[a-z0-9_]{1,100}$/;

/** 合并到预设商家（#1250）：表单带 presetKey 而不是 targetMerchantId。 */
export function validateMergeMerchantIntoPresetForm(
  formData: FormData,
): ValidationResult<
  MergeMerchantIntoPresetValues,
  | typeof merchantErrorCodes.merchantInvalid
  | typeof merchantErrorCodes.merchantMergeNameInvalid
  | typeof merchantErrorCodes.merchantPresetInvalid
> {
  const base = parseMergeSourceAndName(formData);
  if (!base.ok) return base;
  const presetKey = formData.get("presetKey");
  if (typeof presetKey !== "string" || !presetKeyPattern.test(presetKey)) {
    return invalid(merchantErrorCodes.merchantPresetInvalid);
  }
  return valid({ ...base.value, presetKey });
}

function parseMerchantTagValues(
  formData: FormData,
): ValidationResult<CreateMerchantTagValues, MerchantValidationErrorCode> {
  const nameResult = parseTextField(formData, "name", {
    maxLength: merchantTagNameMaxLength,
    maxLengthError: merchantErrorCodes.merchantTagNameTooLong,
    requiredError: merchantErrorCodes.merchantTagNameRequired,
  });
  if (!nameResult.ok) return nameResult;

  const iconResult = parseTextField(formData, "icon", {
    maxLength: merchantTagIconMaxLength,
    maxLengthError: merchantErrorCodes.merchantTagIconInvalid,
    requiredError: merchantErrorCodes.merchantTagIconInvalid,
  });
  if (!iconResult.ok) return iconResult;
  if (!merchantTagIconValues.has(iconResult.value)) {
    return invalid(merchantErrorCodes.merchantTagIconInvalid);
  }
  return valid({ icon: iconResult.value, name: nameResult.value });
}

export function validateCreateMerchantTagForm(
  formData: FormData,
): ValidationResult<CreateMerchantTagValues, MerchantValidationErrorCode> {
  return parseMerchantTagValues(formData);
}

export function validateUpdateMerchantTagForm(
  formData: FormData,
): ValidationResult<UpdateMerchantTagValues, MerchantValidationErrorCode> {
  const tagIdResult = parseRequiredUuidField(
    formData,
    "tagId",
    merchantErrorCodes.merchantTagInvalid,
  );
  if (!tagIdResult.ok) return tagIdResult;
  const valuesResult = parseMerchantTagValues(formData);
  return valuesResult.ok
    ? valid({ tagId: tagIdResult.value, ...valuesResult.value })
    : valuesResult;
}

export function validateArchiveMerchantTagForm(
  formData: FormData,
): ValidationResult<
  ArchiveMerchantTagValues,
  typeof merchantErrorCodes.merchantTagInvalid
> {
  const result = parseRequiredUuidField(
    formData,
    "tagId",
    merchantErrorCodes.merchantTagInvalid,
  );
  return result.ok ? valid({ tagId: result.value }) : result;
}

function parseOrderIds(formData: FormData, field: string, max: number) {
  try {
    const ids: unknown = JSON.parse(getFormText(formData, field));
    if (!Array.isArray(ids) || ids.length > max) return null;
    return z
      .array(z.string().uuid())
      .min(1)
      .max(max)
      .refine((values) => new Set(values).size === values.length)
      .safeParse(ids);
  } catch {
    return null;
  }
}

export function validateReorderMerchantsForm(
  formData: FormData,
): ValidationResult<
  { merchantIds: string[] },
  typeof merchantErrorCodes.merchantOrderInvalid
> {
  const result = parseOrderIds(
    formData,
    "merchantIds",
    maxMerchantReorderCount,
  );
  return result?.success
    ? valid({ merchantIds: result.data })
    : invalid(merchantErrorCodes.merchantOrderInvalid);
}

export function validateReorderMerchantTagsForm(
  formData: FormData,
): ValidationResult<
  ReorderMerchantTagsValues,
  typeof merchantErrorCodes.merchantTagOrderInvalid
> {
  const result = parseOrderIds(formData, "tagIds", maxMerchantReorderCount);
  return result?.success
    ? valid({ tagIds: result.data })
    : invalid(merchantErrorCodes.merchantTagOrderInvalid);
}

const optionalWebsiteUrlSchema = z
  .string()
  .trim()
  .refine((value) => typeof parseWebsiteUrl(value) === "string", {
    error: () => merchantErrorMessages[merchantErrorCodes.websiteUrlInvalid],
  })
  // 没写 https:// 时补上。
  .transform((value) => parseWebsiteUrl(value) ?? value)
  .nullable();

export const merchantLedgerParamsSchema = z.object({
  ledgerId: z.string().uuid(),
});
export const merchantParamsSchema = merchantLedgerParamsSchema.extend({
  merchantId: z.string().uuid(),
});
export const merchantListQuerySchema = z.object({
  q: z.string().optional().default(""),
  tagId: z.string().uuid().optional(),
});

const merchantRequestBaseSchema = z.object({
  name: z.string().trim().min(1).max(merchantNameMaxLength),
  note: z.string().trim().max(merchantNoteMaxLength).nullable(),
  siteUrl: optionalWebsiteUrlSchema,
  tagIds: merchantTagIdsSchema.optional().default([]),
});

const addedAliasesSchema = z
  .array(z.string().trim().min(1).max(merchantAliasMaxLength))
  .max(100)
  .refine(
    (values) =>
      new Set(values.map((value) => value.toLowerCase())).size ===
      values.length,
  );

const archivedAliasIdsSchema = z
  .array(z.string().uuid())
  .max(100)
  .refine((values) => new Set(values).size === values.length);

const preferredAliasRequestSchema = z
  .string()
  .trim()
  .min(1)
  .max(merchantAliasMaxLength)
  .nullable();
const aliasesDifferFromNameRefinement = [
  (value: { addedAliases: string[]; name: string }) =>
    aliasesDifferFromName(value.addedAliases, value.name),
  { error: () => merchantErrorMessages[merchantErrorCodes.aliasInvalid] },
] as const;

export const createMerchantRequestSchema = merchantRequestBaseSchema
  .extend({
    addedAliases: addedAliasesSchema.optional().default([]),
    preferredAlias: preferredAliasRequestSchema.optional().default(null),
  })
  .refine(...aliasesDifferFromNameRefinement);

export const updateMerchantRequestSchema = merchantRequestBaseSchema
  .extend({
    addedAliases: addedAliasesSchema,
    archivedAliasIds: archivedAliasIdsSchema,
    preferredAlias: preferredAliasRequestSchema,
  })
  .refine(...aliasesDifferFromNameRefinement);

export const merchantAliasSchema = z.object({
  alias: z.string(),
  created_at: z.string(),
  id: z.string().uuid(),
  is_preferred: z.boolean(),
  merchant_id: z.string().uuid(),
  sort_order: z.number().int(),
});

export const merchantSchema = z.object({
  aliases: z.array(merchantAliasSchema),
  created_at: z.string(),
  display_name: z.string(),
  icon_url: z.string().nullable(),
  id: z.string().uuid(),
  name: z.string(),
  note: z.string().nullable(),
  sort_order: z.number().int(),
  tags: z.array(
    z.object({
      icon: z.string(),
      id: z.string().uuid(),
      merchant_count: z.number().int().nonnegative(),
      name: z.string(),
      sort_order: z.number().int(),
    }),
  ),
  website_url: z.string().nullable(),
});

export const merchantSummarySchema = z.object({
  icon_url: z.string().nullable(),
  id: z.string().uuid(),
  name: z.string(),
});

export const merchantListResponseSchema = z.object({
  canManageMerchants: z.boolean(),
  merchants: z.array(merchantSchema),
  selectedTag: z
    .object({
      icon: z.string(),
      id: z.string().uuid(),
      merchant_count: z.number().int().nonnegative(),
      name: z.string(),
      sort_order: z.number().int(),
    })
    .nullable(),
  tagFilterError: z.string().nullable(),
  tags: z.array(
    z.object({
      icon: z.string(),
      id: z.string().uuid(),
      merchant_count: z.number().int().nonnegative(),
      name: z.string(),
      sort_order: z.number().int(),
    }),
  ),
});
export const merchantOptionsResponseSchema = z.object({
  merchants: z.array(merchantSummarySchema),
});
export const batchArchiveMerchantsRequestSchema = z.object({
  merchantIds: batchIdsSchema,
});

export const merchantPresetMatchQuerySchema = z.object({
  name: z.string().trim().min(1).max(merchantNameMaxLength),
});
export const merchantPresetParamsSchema = merchantLedgerParamsSchema.extend({
  presetKey: z.string().regex(presetKeyPattern),
});
export const merchantPresetMatchResponseSchema = z.object({
  exists: z.boolean(),
  preset: z
    .object({
      aliases: z.array(z.string()),
      iconUrl: z.string().nullable(),
      key: z.string(),
      name: z.string(),
      tagNames: z.array(z.string()),
      websiteUrl: z.string().nullable(),
    })
    .nullable(),
});
export const merchantPresetCreatedResponseSchema = z.object({
  merchantId: z.string().uuid(),
});

/** 新增商家页「直接添加」（#1505）：提交的表单带 presetKey 时按预设添加。 */
export function parseMerchantPresetKey(formData: FormData) {
  const presetKey = formData.get("presetKey");
  return typeof presetKey === "string" && presetKeyPattern.test(presetKey)
    ? presetKey
    : null;
}

export const okResponseSchema = z.object({ ok: z.literal(true) });
export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    status: z.number(),
  }),
});
