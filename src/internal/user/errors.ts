import { translate } from "i18n/translate";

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
  avatarFileRequired: translate("userErrors.userError.avatarFileRequired"),
  avatarFileTooLarge: translate("userErrors.userError.avatarFileTooLarge", {
    sizeMb: String(avatarMaxFileSize / 1024 / 1024),
  }),
  avatarFileTypeUnsupported: translate(
    "userErrors.userError.avatarFileTypeUnsupported",
  ),
  avatarImageUnreadable: translate(
    "userErrors.userError.avatarImageUnreadable",
  ),
  avatarUpdateFailed: translate("userErrors.userError.avatarUpdateFailed"),
  avatarUploadFailed: translate("userErrors.userError.avatarUploadFailed"),
  avatarUrlHttpsRequired: translate(
    "userErrors.userError.avatarUrlHttpsRequired",
  ),
  avatarUrlInvalid: translate("userErrors.userError.avatarUrlInvalid"),
  displayNameLedgerInvalid: translate(
    "userErrors.userError.displayNameLedgerInvalid",
  ),
  displayNameLedgerPermissionDenied: translate(
    "userErrors.userError.displayNameLedgerPermissionDenied",
  ),
  displayNameRequired: translate("userErrors.userError.displayNameRequired"),
  displayNameTooLong: translate("userErrors.userError.displayNameTooLong", {
    displayNameMaxLength: String(displayNameMaxLength),
  }),
  displayNameUpdateFailed: translate(
    "userErrors.userError.displayNameUpdateFailed",
  ),
  ledgerDisplayNamesLoadFailed: translate(
    "userErrors.userError.ledgerDisplayNamesLoadFailed",
  ),
  profileInvalid: translate("userErrors.userError.profileInvalid"),
  profileLoadFailed: translate("userErrors.userError.profileLoadFailed"),
  profileNotFound: translate("userErrors.userError.profileNotFound"),
  profileUpdateFailed: translate("userErrors.userError.profileUpdateFailed"),
  profileUpdateRequired: translate(
    "userErrors.userError.profileUpdateRequired",
  ),
  scopeMismatch: translate("userErrors.userError.scopeMismatch"),
  transactionColorSchemeInvalid: translate(
    "userErrors.userError.transactionColorSchemeInvalid",
  ),
  transactionColorSchemeUpdateFailed: translate(
    "userErrors.userError.transactionColorSchemeUpdateFailed",
  ),
  pickerColumnsInvalid: translate("userErrors.userError.pickerColumnsInvalid"),
  pickerFrequentCountInvalid: translate(
    "userErrors.userError.pickerFrequentCountInvalid",
  ),
  pickerColumnsUpdateFailed: translate(
    "userErrors.userError.pickerColumnsUpdateFailed",
  ),
  homeGreetingSettingsInvalid: translate(
    "userErrors.userError.homeGreetingSettingsInvalid",
  ),
  homeGreetingSettingsUpdateFailed: translate(
    "userErrors.userError.homeGreetingSettingsUpdateFailed",
  ),
  ownEntryTimeSpanLoadFailed: translate(
    "userErrors.userError.ownEntryTimeSpanLoadFailed",
  ),
  themeKeyInvalid: translate("userErrors.userError.themeKeyInvalid"),
  themeKeyUpdateFailed: translate("userErrors.userError.themeKeyUpdateFailed"),
  userInactive: translate("userErrors.userError.userInactive"),
} as const;

/** 同步账本昵称失败的账本级原因。 */
export const ledgerDisplayNameConflictReasons = {
  display_name_placeholder_conflict: translate(
    "userErrors.ledgerDisplayNameConflictReasons.display_name_placeholder_conflict",
  ),
} as const;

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
