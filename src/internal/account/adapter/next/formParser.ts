import { isAccountBalanceText } from "internal/account/util/accountBalance";
import {
  accountErrorCodes,
  type AccountErrorCode,
} from "internal/account/errors";
import {
  accountBalanceAdjustmentSchema,
  accountWebsiteFieldsSchema,
  getAccountBalanceAdjustmentErrorCode,
} from "internal/account/schema";
import {
  accountTypes,
  type AccountType,
} from "internal/account/entity/accountType";
import { parseCardLastDigits } from "utils/cardLastDigits";
import { getFormText, isUuid } from "utils/formData";

export type AccountFormParseResult<T> =
  | { ok: true; value: T }
  | { error: AccountErrorCode; ok: false };

type AccountFormFields = {
  cardLastDigits: string[];
  websiteUrl?: string;
  previewIconUrl?: string;
  currency: string;
  holderPlaceholderId: string | null;
  holderUserIds: string[];
  name: string;
  type: AccountType;
};

export type CreateAccountFormValues = AccountFormFields & {
  initialBalance: number;
};

export type UpdateAccountFormValues = AccountFormFields & {
  accountId: string;
  isDisabled?: boolean;
  targetBalance?: number;
  balanceAdjustmentNote?: string | null;
};

function invalid(error: AccountErrorCode): AccountFormParseResult<never> {
  return { error, ok: false };
}

function parseAccountFields(
  formData: FormData,
): AccountFormParseResult<AccountFormFields> {
  const name = getFormText(formData, "name").trim();
  if (!name) return invalid(accountErrorCodes.nameRequired);

  const type = getFormText(formData, "type").trim();
  const accountType = accountTypes.find((accountType) => accountType === type);
  if (!accountType) return invalid(accountErrorCodes.typeInvalid);

  const currency = getFormText(formData, "currency").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    return invalid(accountErrorCodes.currencyInvalid);
  }

  const holderUserIds = [
    ...new Set(
      formData
        .getAll("holderUserIds")
        .map((value) => String(value).trim())
        .filter(Boolean),
    ),
  ];
  if (holderUserIds.some((userId) => !isUuid(userId))) {
    return invalid(accountErrorCodes.holderInvalid);
  }
  if (holderUserIds.length > 1) {
    return invalid(accountErrorCodes.holderTooMany);
  }

  // 占位持有人与真实成员持有人互斥，两者都为空表示无持有人。
  const holderPlaceholderId =
    getFormText(formData, "holderPlaceholderId") || null;
  if (holderPlaceholderId !== null && !isUuid(holderPlaceholderId)) {
    return invalid(accountErrorCodes.holderInvalid);
  }
  if (holderPlaceholderId !== null && holderUserIds.length > 0) {
    return invalid(accountErrorCodes.holderIdentityInvalid);
  }

  // 表单总会带上（没填为空），保存时按表单内容整组替换。
  const cardLastDigits = parseCardLastDigits(
    formData.getAll("cardLastDigits").map(String),
  );
  if (!cardLastDigits) return invalid(accountErrorCodes.cardLastDigitsInvalid);

  const website = accountWebsiteFieldsSchema.safeParse({
    websiteUrl: formData.get("websiteUrl") ?? undefined,
    previewIconUrl: formData.get("previewIconUrl") ?? undefined,
  });
  if (!website.success) return invalid(accountErrorCodes.websiteUrlInvalid);

  return {
    ok: true,
    value: {
      ...(website.data.websiteUrl !== undefined ? website.data : {}),
      cardLastDigits,
      currency,
      holderPlaceholderId,
      holderUserIds,
      name,
      type: accountType,
    },
  };
}

export function parseCreateAccountForm(
  formData: FormData,
): AccountFormParseResult<CreateAccountFormValues> {
  const fields = parseAccountFields(formData);
  if (!fields.ok) return fields;

  const balanceText = String(formData.get("initialBalance") ?? "").trim();
  const normalizedBalance = balanceText || "0";
  if (!isAccountBalanceText(normalizedBalance)) {
    return invalid(accountErrorCodes.initialBalanceInvalid);
  }

  const initialBalance = Number(normalizedBalance);

  return { ok: true, value: { ...fields.value, initialBalance } };
}

export function parseUpdateAccountForm(
  formData: FormData,
): AccountFormParseResult<UpdateAccountFormValues> {
  const accountId = getFormText(formData, "accountId").trim();
  if (!isUuid(accountId)) return invalid(accountErrorCodes.accountInvalid);

  const fields = parseAccountFields(formData);
  if (!fields.ok) return fields;

  const balanceText = getFormText(formData, "targetBalance").trim();
  if (formData.has("targetBalance") && !isAccountBalanceText(balanceText)) {
    return invalid(accountErrorCodes.balanceInvalid);
  }
  const adjustment = accountBalanceAdjustmentSchema.safeParse({
    ...(formData.has("targetBalance")
      ? { targetBalance: Number(balanceText) }
      : {}),
    ...(formData.has("balanceAdjustmentNote")
      ? {
          balanceAdjustmentNote: getFormText(formData, "balanceAdjustmentNote"),
        }
      : {}),
  });
  if (!adjustment.success) {
    return invalid(getAccountBalanceAdjustmentErrorCode(adjustment.error));
  }
  return {
    ok: true,
    value: {
      ...fields.value,
      accountId,
      // 编辑表单总会带上停用状态；没带时不改。
      ...(formData.has("isDisabled")
        ? { isDisabled: getFormText(formData, "isDisabled") === "true" }
        : {}),
      ...adjustment.data,
    },
  };
}

export function parseArchiveAccountForm(
  formData: FormData,
): AccountFormParseResult<{ accountId: string }> {
  const accountId = getFormText(formData, "accountId").trim();
  return isUuid(accountId)
    ? { ok: true, value: { accountId } }
    : invalid(accountErrorCodes.accountInvalid);
}
