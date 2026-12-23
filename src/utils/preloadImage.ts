// 已经开始预加载的图片地址：同一张图整个页面生命周期只请求一次。
const preloadedSources = new Set<string>();

/**
 * 提前下载并解码图片，之后 <img> 用同一地址时直接从浏览器缓存显示，
 * 不会出现文字先出来、图片晚一拍才出现的情况。
 */
export function preloadImage(src: string) {
  if (typeof window === "undefined" || preloadedSources.has(src)) return;
  preloadedSources.add(src);

  const image = new Image();
  image.decoding = "async";
  image.src = src;
  // 解码失败（如离线）不影响使用，弹窗打开时 <img> 会再请求一次。
  image.decode?.().catch(() => {
    preloadedSources.delete(src);
  });
}
