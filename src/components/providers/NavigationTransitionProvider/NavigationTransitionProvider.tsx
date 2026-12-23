"use client";

import GlobalStyles from "@mui/material/GlobalStyles";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
} from "react";
import type { MouseEvent, ReactNode } from "react";

import { designTokens } from "theme/theme";

export type NavigationDirection = "forward" | "back";

type StartNavigation = (
  href: string,
  direction: NavigationDirection,
) => boolean;

const NavigationTransitionContext = createContext<StartNavigation | null>(null);

const directionAttribute = "data-navigation-direction";
/** 底部导航单独成层，推入切页时固定不动。 */
export const navigationFixedLayerName = "app-bottom-navigation";

const { duration, easing, underOffset, maxWait } =
  designTokens.motion.navigationPush;

const slide = `${duration}ms ${easing} both`;
const forward = `html[${directionAttribute}="forward"]`;
const back = `html[${directionAttribute}="back"]`;

export const navigationTransitionStyles = {
  "@keyframes navigationPushIn": {
    from: { transform: "translateX(100%)" },
    to: { transform: "translateX(0)" },
  },
  "@keyframes navigationPushUnder": {
    from: { transform: "translateX(0)" },
    to: { transform: `translateX(${underOffset})` },
  },
  // 返回用单独的关键帧，不用 reverse：reverse 会把缓动曲线也倒过来（先慢后快），
  // 退出显得拖沓。单独写才能和进入同一条曲线（先快后缓）。
  "@keyframes navigationPopOut": {
    from: { transform: "translateX(0)" },
    to: { transform: "translateX(100%)" },
  },
  "@keyframes navigationPopUnder": {
    from: { transform: `translateX(${underOffset})` },
    to: { transform: "translateX(0)" },
  },
  [`${forward}::view-transition-old(root)`]: {
    animation: `navigationPushUnder ${slide}`,
  },
  [`${forward}::view-transition-new(root)`]: {
    animation: `navigationPushIn ${slide}`,
    boxShadow: "-6px 0 18px rgba(0, 0, 0, 0.08)",
  },
  // 返回：旧页在上层向右滑出，下面的页面从左侧回到原位。
  [`${back}::view-transition-old(root)`]: {
    animation: `navigationPopOut ${slide}`,
    boxShadow: "-6px 0 18px rgba(0, 0, 0, 0.08)",
    zIndex: 1,
  },
  [`${back}::view-transition-new(root)`]: {
    animation: `navigationPopUnder ${slide}`,
  },
  // 推入本身就是出场动画，骨架不再叠加淡入（只改时长，不会在动画结束后重播）。
  [`html[${directionAttribute}] [data-loading-fade]`]: {
    animationDuration: "0s",
  },
  [`html[${directionAttribute}]::view-transition-group(${navigationFixedLayerName}), html[${directionAttribute}]::view-transition-old(${navigationFixedLayerName}), html[${directionAttribute}]::view-transition-new(${navigationFixedLayerName})`]:
    { animation: "none" },
} as const;

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 进入下一层页面时用 View Transitions 做 iOS 式推入，返回按钮反向。
 * 不支持 View Transitions、减弱动态效果、同一页面只改 query 时不做动画，交给 Link 原样跳转。
 * 底部导航切换与浏览器 / 手势返回不经过这里，不加动画。
 */
export function NavigationTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const finish = useRef<(() => void) | null>(null);

  // 新页面（通常是骨架）提交后再让浏览器截取新画面。
  useLayoutEffect(() => {
    finish.current?.();
  }, [pathname]);

  const start = useCallback<StartNavigation>(
    (href, direction) => {
      if (
        typeof document.startViewTransition !== "function" ||
        prefersReducedMotion()
      )
        return false;
      const target = new URL(href, window.location.href);
      if (
        target.origin !== window.location.origin ||
        target.pathname === window.location.pathname
      )
        return false;

      const root = document.documentElement;
      root.setAttribute(directionAttribute, direction);
      const transition = document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            const timer = window.setTimeout(() => {
              transition.skipTransition();
              done();
            }, maxWait);
            function done() {
              window.clearTimeout(timer);
              finish.current = null;
              resolve();
            }
            finish.current = done;
            router.push(href);
          }),
      );
      transition.finished.finally(() =>
        root.removeAttribute(directionAttribute),
      );
      return true;
    },
    [router],
  );

  return (
    <NavigationTransitionContext.Provider value={start}>
      <GlobalStyles styles={navigationTransitionStyles} />
      {children}
    </NavigationTransitionContext.Provider>
  );
}

/** 未被取消、无修饰键的普通左键点击（含触屏点按）。 */
export function isPlainLeftClick(event: MouseEvent) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * 给 Link 的 onClick：普通点击时接管跳转并播放推入动画，返回是否已接管。
 * 不在 Provider 内（测试、Storybook）或未保存守卫已取消点击时，保持 Link 原有行为。
 */
export function useNavigationTransitionClick(
  href: string,
  direction: NavigationDirection,
) {
  const start = useContext(NavigationTransitionContext);
  return useCallback(
    (event: MouseEvent) => {
      if (!start || !isPlainLeftClick(event)) return false;
      if (!start(href, direction)) return false;
      event.preventDefault();
      return true;
    },
    [direction, href, start],
  );
}
