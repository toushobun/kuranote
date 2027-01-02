import { maxCardLastDigitsCount } from "utils/cardLastDigits";
import { parseWebsiteUrl } from "utils/websiteIcons";
import { isValidTargetBalance } from "./util/accountBalance";
import { z } from "@hono/zod-openapi";

import { accountHolderRoles } from "internal/account/entity/accountHolderRole";
import { accountTypes } from "internal/account/entity/accountType";
import { themeColorKeys } from "theme/themeColorTokens";
import {
  accountErrorCodes,
  accountErrorMessages,
  type AccountErrorCode,
} from "./errors";

export const accountBalanceAdjustmentSchema = z.object({
  targetBalance: z
    .number()
    .finite()
    .refine(isValidTargetBalance, {
      error: () => accountErrorMessages[accountErrorCodes.balanceInvalid],
    })
    .optional(),
  balanceAdjustmentNote: z
    .string()
    .trim()
    .max(2000, {
      error: () =>
        accountErrorMessages[accountErrorCodes.adjustmentNoteInvalid],
    })
    .nullable()
    .optional(),
});

/**
 * zod 的失败原因只按字段路径映射错误码，不依赖 issue.message 的具体文本，
 * 因此当 targetBalance 在到达 refine 前就被 `.finite()` 拦下（例如 NaN、Infinity）
 * 时也能得到正确的错误码。formParser 和 Service 共用同一份判定逻辑。
 */
export function getAccountBalanceAdjustmentErrorCode(
  error: z.ZodError,
): AccountErrorCode {
  return error.issues[0]?.path[0] === "balanceAdjustmentNote"
    ? accountErrorCodes.adjustmentNoteInvalid
    : accountErrorCodes.balanceInvalid;
}

const moneyValueSchema = z.union([z.number(), z.string()]);

export const accountLedgerParamsSchema = z.object({
  ledgerId: z.string().uuid(),
});

export const accountParamsSchema = accountLedgerParamsSchema.extend({
  accountId: z.string().uuid(),
});

export const accountWebsiteFieldsSchema = z.object({
  websiteUrl: z
    .string()
    .trim()
    .refine((url) => parseWebsiteUrl(url) !== undefined, {
      error: () => accountErrorMessages[accountErrorCodes.websiteUrlInvalid],
    })
    .optional()
    .openapi({
      description:
        "官网网址，可省略 https:// 与 www.（如 boc.cn）；空字符串表示清除。新增或改了网址且 previewIconUrl 不是本网址图标时，保存时自动获取图标，并保存实际取到图标的写法（能用时补 www.）",
    }),
  previewIconUrl: z.string().optional().openapi({
    description:
      "头像：已获取的本网址图标地址、预设图标 kura:<图标 key>（如 kura:bank），或网页上传到本账本的图片地址；网址没变时传空表示改用文字图标",
  }),
});

const accountFieldsSchema = accountWebsiteFieldsSchema.extend({
  currency: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/),
  /**
   * 与 holderUserIds 互斥；两者都为空表示无持有人。省略本字段等同于 null，
   * 编辑时会移除原占位持有人（#816 确认保持此语义）；非活跃成员持有人由数据库保留（#808）。
   */
  holderPlaceholderId: z.string().uuid().nullable().optional(),
  holderUserIds: z.array(z.string().uuid()).max(1),
  cardLastDigits: z
    .array(z.string().regex(/^\d{4}$/))
    .max(maxCardLastDigitsCount)
    .optional()
    .openapi({
      description:
        "卡号后四位（可多个，如实体卡与 Apple Pay 号码），拍照记账按小票上的卡号末尾选付款账户；编辑时省略表示不改，空数组表示清除",
    }),
  name: z.string().trim().min(1),
  type: z.enum(accountTypes),
});

export const createAccountRequestSchema = accountFieldsSchema.extend({
  initialBalance: z.number().finite(),
});

export const updateAccountRequestSchema = accountFieldsSchema
  .extend(accountBalanceAdjustmentSchema.shape)
  .extend({
    isDisabled: z.boolean().optional().openapi({
      description:
        "停用账户（true）或重新启用（false）：停用的账户记账时不出现在账户选择里，记录与余额不受影响；省略表示不改",
    }),
  });

const accountHolderBaseSchema = z.object({
  display_name: z.string(),
  id: z.string().uuid(),
  role: z.enum(accountHolderRoles),
  share_ratio: moneyValueSchema.nullable(),
});

const accountHolderSchema = z.discriminatedUnion("kind", [
  accountHolderBaseSchema.extend({
    display_color: z.enum(themeColorKeys),
    email: z.string().email().nullable(),
    kind: z.literal("member"),
    placeholder_id: z.null(),
    user_id: z.string().uuid(),
  }),
  accountHolderBaseSchema.extend({
    display_color: z.null(),
    email: z.null(),
    kind: z.literal("placeholder"),
    placeholder_id: z.string().uuid(),
    user_id: z.null(),
  }),
]);

const accountSchema = z.object({
  card_last_digits: z.array(z.string()),
  created_at: z.string(),
  website_url: z.string().nullable(),
  icon_url: z.string().nullable(),
  currency: z.string(),
  current_balance: moneyValueSchema,
  holders: z.array(accountHolderSchema),
  id: z.string().uuid(),
  initial_balance: moneyValueSchema,
  is_disabled: z.boolean(),
  name: z.string(),
  sort_order: z.number(),
  type: z.enum(accountTypes),
});

const holderOptionSchema = z.object({
  // 新增 / 编辑账户的持有人头像按成员个性色显示。
  display_color: z.enum(themeColorKeys),
  display_name: z.string(),
  email: z.string().email().nullable(),
  user_id: z.string().uuid(),
});

export const accountsViewResponseSchema = z.object({
  accounts: z.array(accountSchema),
  baseCurrency: z.string(),
  canManageAccounts: z.boolean(),
  canWriteTransactions: z.boolean(),
  holderOptions: z.array(holderOptionSchema),
  placeholderHolderOptions: z.array(
    z.object({
      display_name: z.string(),
      placeholder_id: z.string().uuid(),
    }),
  ),
});

export const createdAccountResponseSchema = z.object({
  accountId: z.string().uuid(),
});

export const okResponseSchema = z.object({ ok: z.literal(true) });

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    status: z.number(),
  }),
});
