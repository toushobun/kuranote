export const entityAvatarErrorCodes = {
  imageFetchFailed: "entity_avatar_image_fetch_failed",
  imageInvalid: "entity_avatar_image_invalid",
  imageUrlInvalid: "entity_avatar_image_url_invalid",
  storageFailed: "entity_avatar_storage_failed",
} as const;

export const entityAvatarErrorMessages = {
  imageFetchFailed: "没有取到这张图片，请确认是图片网址。",
  imageInvalid: "图片读取失败，请换一张图片。",
  imageUrlInvalid: "图片网址格式不正确。",
  storageFailed: "图片保存失败，请稍后重试。",
} as const;
