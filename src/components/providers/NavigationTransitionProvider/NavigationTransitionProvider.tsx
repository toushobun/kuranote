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

/**
 * forward / back：进入下一层、返回上一层（iOS 式推入）。
 * tabLeft / tabRight：底部导航切到左侧 / 右侧的主页面，整页左右滑动。
 * expand / collapse：记一笔从记账按钮中心圆形展开、关闭时收回（需要 origin）。
 */
export type NavigationDirection =
  | "forward"
  | "back"
  | "tabLeft"
  | "tabRight"
  | "expand"
  | "collapse";

/** 圆形展开 / 收回的圆心（视口坐标）。 */
export type NavigationOrigin = { x: number; y: number };

export type StartNavigation = (
  href: string,
  direction: NavigationDirection,
  origin?: NavigationOrigin,
) => boolean;

const NavigationTransitionContext = createContext<StartNavigation | null>(null);
const NavigationRevealOriginContext = createContext<
  (() => NavigationOrigin | null) | null
>(null);

const directionAttribute = "data-navigation-direction";
/** 底部导航单独成层，推入切页时固定不动。 */
export const navigationFixedLayerName = "app-bottom-navigation";

const { duration, easing, underOffset, maxWait } =
  designTokens.motion.navigationPush;
const tab = designTokens.motion.navigationTab;
const reveal = designTokens.motion.navigationReveal;

const slide = `${duration}ms ${easing} both`;
const tabSlide = `${tab.duration}ms ${easing} both`;
const forward = `html[${directionAttribute}="forward"]`;
const back = `html[${directionAttribute}="back"]`;
const tabLeft = `html[${directionAttribute}="tabLeft"]`;
const tabRight = `html[${directionAttribute}="tabRight"]`;
const expand = `html[${directionAttribute}="expand"]`;
const collapse = `html[${directionAttribute}="collapse"]`;

const originX = "--navigation-origin-x";
const originY = "--navigation-origin-y";
const originRadius = "--navigation-origin-radius";
const revealCircle = (radius: string) =>
  `circle(${radius} at var(${originX}) var(${originY}))`;

/** 记一笔的全屏层（加载骨架、记账弹框）带上这个属性，圆形展开 / 收回时单独成层。 */
export const navigationRevealLayerAttribute = "data-navigation-reveal-layer";
const navigationRevealLayerName = "navigation-reveal-layer";

/** 用在底部导航的 sx：圆形展开 / 收回时不单独成层，跟着页面一起被圆形盖住或露出。 */
export const duringNavigationRevealSelector = `${expand} &, ${collapse} &`;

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
  "@keyframes navigationTabOutLeft": {
    from: { transform: "translateX(0)" },
    to: { transform: "translateX(-100%)" },
  },
  "@keyframes navigationTabInRight": {
    from: { transform: "translateX(100%)" },
    to: { transform: "translateX(0)" },
  },
  "@keyframes navigationTabOutRight": {
    from: { transform: "translateX(0)" },
    to: { transform: "translateX(100%)" },
  },
  "@keyframes navigationTabInLeft": {
    from: { transform: "translateX(-100%)" },
    to: { transform: "translateX(0)" },
  },
  // 切到右侧的标签：旧页向左滑出、新页从右侧跟进；切到左侧反之。
  [`${tabRight}::view-transition-old(root)`]: {
    animation: `navigationTabOutLeft ${tabSlide}`,
  },
  [`${tabRight}::view-transition-new(root)`]: {
    animation: `navigationTabInRight ${tabSlide}`,
  },
  [`${tabLeft}::view-transition-old(root)`]: {
    animation: `navigationTabOutRight ${tabSlide}`,
  },
  [`${tabLeft}::view-transition-new(root)`]: {
    animation: `navigationTabInLeft ${tabSlide}`,
  },
  "@keyframes navigationRevealExpand": {
    from: { clipPath: revealCircle("0px") },
    to: { clipPath: revealCircle(`var(${originRadius})`) },
  },
  "@keyframes navigationRevealCollapse": {
    from: { clipPath: revealCircle(`var(${originRadius})`) },
    to: { clipPath: revealCircle("0px") },
  },
  "@keyframes navigationRevealLayerFadeIn": {
    from: { opacity: 0 },
    [`${reveal.contentFadeInFrom * 100}%`]: { opacity: 0 },
    to: { opacity: 1 },
  },
  "@keyframes navigationRevealLayerFadeOut": {
    from: { opacity: 1 },
    [`${reveal.contentFadeOutBy * 100}%`]: { opacity: 0 },
    to: { opacity: 0 },
  },
  // 记一笔的全屏层在圆形展开 / 收回期间单独成层，页面其余部分留在 root。
  [`${expand} [${navigationRevealLayerAttribute}], ${collapse} [${navigationRevealLayerAttribute}]`]:
    { viewTransitionName: navigationRevealLayerName },
  // 圆里先是主题色浅色，再显出记一笔（#1383）。
  [`html[${directionAttribute}]::view-transition-group(${navigationRevealLayerName})`]:
    { backgroundColor: `var(--user-theme-accent-pale)` },
  // 展开：原页面不动（记一笔背后的空页面不显示），主题色的圆从按钮中心铺开，记一笔在后半段淡入。
  [`${expand}::view-transition-old(root)`]: { animation: "none" },
  [`${expand}::view-transition-new(root)`]: { animation: "none", opacity: 0 },
  [`${expand}::view-transition-group(${navigationRevealLayerName})`]: {
    animation: `navigationRevealExpand ${reveal.expand}ms ${reveal.easing} both`,
  },
  [`${expand}::view-transition-new(${navigationRevealLayerName})`]: {
    animation: `navigationRevealLayerFadeIn ${reveal.expand}ms ${reveal.easing} both`,
  },
  // 收回：下面直接是要回去的页面，记一笔先褪回主题色，圆再缩回按钮中心。
  [`${collapse}::view-transition-old(root)`]: { animation: "none", opacity: 0 },
  [`${collapse}::view-transition-new(root)`]: { animation: "none" },
  [`${collapse}::view-transition-group(${navigationRevealLayerName})`]: {
    animation: `navigationRevealCollapse ${reveal.collapse}ms ${reveal.easing} both`,
  },
  [`${collapse}::view-transition-old(${navigationRevealLayerName})`]: {
    animation: `navigationRevealLayerFadeOut ${reveal.collapse}ms ${reveal.easing} both`,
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

/** 以 origin 为圆心、能盖满整个视口的半径。 */
function coverRadius({ x, y }: NavigationOrigin) {
  return Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
}

/**
 * 用 View Transitions 做页面转场：进入下一层 iOS 式推入、返回反向；
 * 底部导航切换左右滑动；记一笔圆形展开 / 收回。
 * 不支持 View Transitions、减弱动态效果、同一页面只改 query 时不做动画，交给调用方原样跳转。
 * 浏览器 / 手势返回不经过这里，不加动画。
 */
export function NavigationTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const finish = useRef<(() => void) | null>(null);
  // 最近一次圆形展开的圆心与目标页；离开该页后作废，收回时缩回这里。
  const expandOrigin = useRef<{
    origin: NavigationOrigin;
    pathname: string;
  } | null>(null);

  // 新页面（通常是骨架）提交后再让浏览器截取新画面。
  useLayoutEffect(() => {
    finish.current?.();
    if (expandOrigin.current && expandOrigin.current.pathname !== pathname)
      expandOrigin.current = null;
  }, [pathname]);

  const revealOrigin = useCallback(
    () => expandOrigin.current?.origin ?? null,
    [],
  );

  const start = useCallback<StartNavigation>(
    (href, direction, origin) => {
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
      if (direction === "expand" && origin)
        expandOrigin.current = { origin, pathname: target.pathname };
      if (origin) {
        root.style.setProperty(originX, `${origin.x}px`);
        root.style.setProperty(originY, `${origin.y}px`);
        root.style.setProperty(originRadius, `${coverRadius(origin)}px`);
      }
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
      transition.finished.finally(() => {
        root.removeAttribute(directionAttribute);
        for (const name of [originX, originY, originRadius])
          root.style.removeProperty(name);
      });
      return true;
    },
    [router],
  );

  return (
    <NavigationTransitionContext.Provider value={start}>
      <NavigationRevealOriginContext.Provider value={revealOrigin}>
        <GlobalStyles styles={navigationTransitionStyles} />
        {children}
      </NavigationRevealOriginContext.Provider>
    </NavigationTransitionContext.Provider>
  );
}

/** 取得转场入口；不在 Provider 内（测试、Storybook）时为 null，调用方原样跳转。 */
export function useNavigationTransition() {
  return useContext(NavigationTransitionContext);
}

/**
 * 当前页是圆形展开进来的时候，返回展开时的圆心（关闭时缩回那里）；否则为 null。
 * 不在 Provider 内时也为 null。
 */
export function useNavigationRevealOrigin() {
  const get = useContext(NavigationRevealOriginContext);
  return useCallback(() => get?.() ?? null, [get]);
}

/** 元素中心的视口坐标，作为圆形展开 / 收回的圆心。 */
export function elementCenter(element: Element): NavigationOrigin {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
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
  const start = useNavigationTransition();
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
