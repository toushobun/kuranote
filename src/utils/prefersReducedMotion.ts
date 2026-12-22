/** 系统「减弱动态效果」的媒体查询。 */
export const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

/** 当前是否开启了系统「减弱动态效果」。无法判断（服务端、不支持 matchMedia）时视为未开启。 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.(reducedMotionQuery).matches ?? false;
}
