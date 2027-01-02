import type { LocaleMessages } from "../../localeMessagesType";

export const actionSuccess = {
  avatarChanged: "Avatar updated.",
  displayNameSaved: "Nickname saved.",
  googleUnlinked: "Google account unlinked.",
  otpSent: "Verification code sent. Please check your email.",
  passwordChanged: "Password changed.",
  pickerColumnsSaved: "Display count saved.",
  registered: "Registration complete.",
  transactionColorSchemeSaved: "Income/expense colors saved.",
} as const satisfies LocaleMessages["actionSuccess"];
