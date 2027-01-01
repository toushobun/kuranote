import { translatedMessages } from "i18n/translatedMessages";

export const websiteIconErrorCodes = {
  fetchFailed: "website_icon_fetch_failed",
  redirectInvalid: "website_icon_redirect_invalid",
  storageFailed: "website_icon_storage_failed",
  websiteInvalid: "website_url_invalid",
} as const;

export const websiteIconErrorMessages = translatedMessages({
  fetchFailed: "websiteIconErrors.websiteIconError.fetchFailed",
  redirectInvalid: "websiteIconErrors.websiteIconError.redirectInvalid",
  websiteInvalid: "websiteIconErrors.websiteIconError.websiteInvalid",
  credentialsNotAllowed:
    "websiteIconErrors.websiteIconError.credentialsNotAllowed",
  internalNetwork: "websiteIconErrors.websiteIconError.internalNetwork",
  notPublic: "websiteIconErrors.websiteIconError.notPublic",
});
