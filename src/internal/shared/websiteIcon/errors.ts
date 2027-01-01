import { translate } from "i18n/translate";

export const websiteIconErrorCodes = {
  fetchFailed: "website_icon_fetch_failed",
  redirectInvalid: "website_icon_redirect_invalid",
  storageFailed: "website_icon_storage_failed",
  websiteInvalid: "website_url_invalid",
} as const;

export const websiteIconErrorMessages = {
  fetchFailed: translate("websiteIconErrors.websiteIconError.fetchFailed"),
  redirectInvalid: translate(
    "websiteIconErrors.websiteIconError.redirectInvalid",
  ),
  websiteInvalid: translate(
    "websiteIconErrors.websiteIconError.websiteInvalid",
  ),
  credentialsNotAllowed: translate(
    "websiteIconErrors.websiteIconError.credentialsNotAllowed",
  ),
  internalNetwork: translate(
    "websiteIconErrors.websiteIconError.internalNetwork",
  ),
  notPublic: translate("websiteIconErrors.websiteIconError.notPublic"),
} as const;
