import type { LocaleMessages } from "../../localeMessagesType";

export const sharedErrors = {
  sharedError: {
    notFound: "The requested resource was not found.",
    authRequired: "Please log in.",
    internalError: "An unknown server error occurred. Please try again later.",
    originInvalid: "Invalid request origin.",
    validationInvalid: "Invalid request parameters.",
  },
} as const satisfies LocaleMessages["sharedErrors"];
