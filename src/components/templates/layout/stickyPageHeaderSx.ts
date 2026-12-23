type ResponsiveLength = { sm: string; xs: string };

/**
 * 页面顶部一排固定置顶的共用样式。
 * top 填这一排原本离窗口顶部的距离（安全区 + 页面顶部内边距），页面在顶端时不移动；
 * ::before 盖住这一排上方（状态栏一带），滚动内容不从上面透出。
 */
export function createStickyPageHeaderSx({
  background,
  coverBackground = { bgcolor: "inherit" },
  coverHeight,
  top,
}: {
  background: Record<string, unknown>;
  coverBackground?: Record<string, unknown>;
  coverHeight?: ResponsiveLength | string;
  top: ResponsiveLength;
}) {
  return {
    ...background,
    position: "sticky",
    top,
    zIndex: 3,
    "&::before": {
      ...coverBackground,
      bottom: "100%",
      content: '""',
      height: coverHeight ?? top,
      left: 0,
      position: "absolute",
      right: 0,
    },
  } as const;
}
