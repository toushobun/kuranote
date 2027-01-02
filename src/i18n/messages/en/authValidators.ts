import type { LocaleMessages } from "../../localeMessagesType";

export const authValidators = {
  passwordRuleMessage:
    "Passwords must be at least 8 characters and include both letters and numbers.",
  passwordRuleText: "8–72 characters, with letters and numbers",
  registerValidation: {
    displayNameTooLong:
      "Nickname can be at most {displayNameMaxLength} characters.",
    emailFormatInvalid: "Invalid email format",
    emailTooLong: "Email can be at most {emailMaxLength} characters.",
    otpFormatInvalid: "Enter the 6-digit code",
    passwordConfirmationMismatch: "The passwords do not match.",
    passwordConfirmTooLong:
      "Password confirmation can be at most {passwordMaxLength} characters.",
    passwordTooLong: "Password can be at most {passwordMaxLength} characters.",
  },
} as const satisfies LocaleMessages["authValidators"];
