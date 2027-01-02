/** 自己的头像（个人主页、「我的」顶部卡片）共用样式：无头像时显示昵称首字。 */
export function createProfileAvatarSx(size: number) {
  return {
    bgcolor: "var(--user-theme-icon-badge-bg)",
    color: "var(--user-theme-icon-badge-color)",
    fontSize: Math.round(size * 0.375),
    fontWeight: 700,
    height: size,
    width: size,
  } as const;
}
