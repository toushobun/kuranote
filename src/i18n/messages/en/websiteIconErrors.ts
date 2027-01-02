import type { LocaleMessages } from "../../localeMessagesType";

export const websiteIconErrors = {
  websiteIconError: {
    fetchFailed: "Could not get the site icon. Check the URL and try again.",
    redirectInvalid:
      "Could not verify the site icon source. Please try again later.",
    websiteInvalid: "Invalid URL format.",
    credentialsNotAllowed: "The URL cannot contain login credentials.",
    internalNetwork:
      "The URL cannot point to this device or an internal network.",
    notPublic: "The URL must point to a publicly accessible site.",
  },
} as const satisfies LocaleMessages["websiteIconErrors"];
