import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";

export const displayNameMaxLength = 100;

/** 头像文件上限，与 avatars bucket 的 file_size_limit 一致。 */
export const avatarMaxFileSize = 1024 * 1024;

/** 头像允许的 MIME 类型，与 avatars bucket 的 allowed_mime_types 一致。 */
export const avatarMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AvatarMimeType = (typeof avatarMimeTypes)[number];

export const userErrorMessages = {
  get avatarFileRequired() {
    return translate("userErrors.userError.avatarFileRequired");
  },
  get avatarFileTooLarge() {
    return translate("userErrors.userError.avatarFileTooLarge", {
      sizeMb: String(avatarMaxFileSize / 1024 / 1024),
    });
  },
  get avatarFileTypeUnsupported() {
    return translate("userErrors.userError.avatarFileTypeUnsupported");
  },
  get avatarImageUnreadable() {
    return translate("userErrors.userError.avatarImageUnreadable");
  },
  get avatarUpdateFailed() {
    return translate("userErrors.userError.avatarUpdateFailed");
  },
  get avatarUploadFailed() {
    return translate("userErrors.userError.avatarUploadFailed");
  },
  get avatarUrlHttpsRequired() {
    return translate("userErrors.userError.avatarUrlHttpsRequired");
  },
  get avatarUrlInvalid() {
    return translate("userErrors.userError.avatarUrlInvalid");
  },
  get displayNameLedgerInvalid() {
    return translate("userErrors.userError.displayNameLedgerInvalid");
  },
  get displayNameLedgerPermissionDenied() {
    return translate("userErrors.userError.displayNameLedgerPermissionDenied");
  },
  get displayNameRequired() {
    return translate("userErrors.userError.displayNameRequired");
  },
  get displayNameTooLong() {
    return translate("userErrors.userError.displayNameTooLong", {
      displayNameMaxLength: String(displayNameMaxLength),
    });
  },
  get displayNameUpdateFailed() {
    return translate("userErrors.userError.displayNameUpdateFailed");
  },
  get ledgerDisplayNamesLoadFailed() {
    return translate("userErrors.userError.ledgerDisplayNamesLoadFailed");
  },
  get profileInvalid() {
    return translate("userErrors.userError.profileInvalid");
  },
  get profileLoadFailed() {
    return translate("userErrors.userError.profileLoadFailed");
  },
  get profileNotFound() {
    return translate("userErrors.userError.profileNotFound");
  },
  get profileUpdateFailed() {
    return translate("userErrors.userError.profileUpdateFailed");
  },
  get profileUpdateRequired() {
    return translate("userErrors.userError.profileUpdateRequired");
  },
  get scopeMismatch() {
    return translate("userErrors.userError.scopeMismatch");
  },
  get transactionColorSchemeInvalid() {
    return translate("userErrors.userError.transactionColorSchemeInvalid");
  },
  get transactionColorSchemeUpdateFailed() {
    return translate("userErrors.userError.transactionColorSchemeUpdateFailed");
  },
  get pickerColumnsInvalid() {
    return translate("userErrors.userError.pickerColumnsInvalid");
  },
  get pickerFrequentCountInvalid() {
    return translate("userErrors.userError.pickerFrequentCountInvalid");
  },
  get pickerColumnsUpdateFailed() {
    return translate("userErrors.userError.pickerColumnsUpdateFailed");
  },
  get homeGreetingSettingsInvalid() {
    return translate("userErrors.userError.homeGreetingSettingsInvalid");
  },
  get homeGreetingSettingsUpdateFailed() {
    return translate("userErrors.userError.homeGreetingSettingsUpdateFailed");
  },
  get ownEntryTimeSpanLoadFailed() {
    return translate("userErrors.userError.ownEntryTimeSpanLoadFailed");
  },
  get localeInvalid() {
    return translate("userErrors.userError.localeInvalid");
  },
  get localeUpdateFailed() {
    return translate("userErrors.userError.localeUpdateFailed");
  },
  get themeKeyInvalid() {
    return translate("userErrors.userError.themeKeyInvalid");
  },
  get themeKeyUpdateFailed() {
    return translate("userErrors.userError.themeKeyUpdateFailed");
  },
  get userInactive() {
    return translate("userErrors.userError.userInactive");
  },
} as const;

/** 同步账本昵称失败的账本级原因。 */
export const ledgerDisplayNameConflictReasons = translatedMessages({
  display_name_placeholder_conflict:
    "userErrors.ledgerDisplayNameConflictReasons.display_name_placeholder_conflict",
});

export type LedgerDisplayNameConflictCode =
  keyof typeof ledgerDisplayNameConflictReasons;

export function isLedgerDisplayNameConflictCode(
  value: unknown,
): value is LedgerDisplayNameConflictCode {
  return (
    typeof value === "string" &&
    Object.hasOwn(ledgerDisplayNameConflictReasons, value)
  );
}

/** 列出每个失败账本及原因，整次修改未保存。 */
export function formatLedgerDisplayNameConflictMessage(
  conflicts: readonly {
    code: LedgerDisplayNameConflictCode;
    ledgerName: string;
  }[],
): string {
  const details = conflicts
    .map(({ code, ledgerName }) =>
      translate("userErrors.ledgerDisplayNameConflict.detail", {
        ledgerName,
        reason: ledgerDisplayNameConflictReasons[code],
      }),
    )
    .join("；");

  return translate("userErrors.ledgerDisplayNameConflict.message", { details });
}
