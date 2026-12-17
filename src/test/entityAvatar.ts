/**
 * 没有图标的头像会显示名称文字（#1149），按名称找元素时跳过头像，只找名称本身。
 * 用法：screen.getByText("超市", ignoreEntityAvatarText)
 */
export const ignoreEntityAvatarText = {
  ignore: "script, style, .EntityAvatar-root",
} as const;
