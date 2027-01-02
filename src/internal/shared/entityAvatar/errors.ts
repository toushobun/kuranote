import { translatedMessages } from "i18n/translatedMessages";

export const entityAvatarErrorCodes = {
  imageFetchFailed: "entity_avatar_image_fetch_failed",
  imageInvalid: "entity_avatar_image_invalid",
  imageUrlInvalid: "entity_avatar_image_url_invalid",
  storageFailed: "entity_avatar_storage_failed",
} as const;

export const entityAvatarErrorMessages = translatedMessages({
  imageFetchFailed: "entityAvatar.errors.imageFetchFailed",
  imageInvalid: "entityAvatar.errors.imageInvalid",
  imageUrlInvalid: "entityAvatar.errors.imageUrlInvalid",
  storageFailed: "entityAvatar.errors.storageFailed",
});
