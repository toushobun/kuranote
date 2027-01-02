"use client";

import GlobalStyles from "@mui/material/GlobalStyles";
import { usePathname, useRouter } from "next/navigation";
import { flushSync } from "react-dom";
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
 * expand / collapse：打开全屏的新建页面时从按钮中心圆形展开、返回时收回（需要 origin）。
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

export type NavigationOptions = {
  /** 圆形展开 / 收回时连底部导航一起盖住（记一笔这类盖住整屏的层）。 */
  coverNavigation?: boolean;
  /** 替换当前历史而不是新增一条（同 Link 的 replace）。 */
  replace?: boolean;
};

export type StartNavigation = (
  href: string,
  direction: NavigationDirection,
  origin?: NavigationOrigin,
  options?: NavigationOptions,
) => boolean;

const NavigationTransitionContext = createContext<StartNavigation | null>(null);
/** 当前页是怎么进来的（带转场进来时的方向与圆心）。 */
export type NavigationEntry = {
  direction: NavigationDirection;
  origin?: NavigationOrigin;
};
/**
 * 当前页里打开 / 关闭全屏弹层（如创建账本向导）时圆形展开 / 收回：
 * update 里同步改状态打开或关闭弹层，弹层根元素带 navigationRevealLayerAttribute。
 * 返回是否已播放动画；为 false 时 update 未执行，调用方照常更新。
 */
export type RevealInPage = (
  direction: "expand" | "collapse",
  origin: NavigationOrigin,
  update: () => void,
) => boolean;
const RevealInPageContext = createContext<RevealInPage | null>(null);
const NavigationEntryContext = createContext<
  (() => NavigationEntry | null) | null
>(null);

const directionAttribute = "data-navigation-direction";
/** 底部导航单独成层，推入切页时固定不动。 */
export const navigationFixedLayerName = "app-bottom-navigation";
/** 点「记一笔」迸出的爪印：圆形展开期间单独成层，飞在展开的圆上面（#1477）。 */
export const quickRecordPawBurstLayerName = "quick-record-paw-burst";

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

/** 盖住整屏的全屏层（记一笔的加载骨架、记账弹框）带上这个属性，圆形展开 / 收回时单独成层。 */
export const navigationRevealLayerAttribute = "data-navigation-reveal-layer";
/** 页面外框带上这个属性：页面里没有全屏层时，整页作为展开 / 收回的那一层。 */
export const navigationRevealPageAttribute = "data-navigation-reveal-page";
const navigationRevealLayerName = "navigation-reveal-layer";
// 只在新画面（展开）或旧画面（收回）里给那一层命名：页面外框新旧都在，两边都命名就成了「同一层变形」。
const phaseAttribute = "data-navigation-reveal-phase";
const coverNavigationAttribute = "data-navigation-cover-nav";
const inRevealPhase = `html[${phaseAttribute}]`;

/** 用在底部导航的 sx：盖住整屏的展开 / 收回时不单独成层，跟着页面一起被圆形盖住或露出。 */
export const duringNavigationRevealSelector = `html[${coverNavigationAttribute}] &`;
/**
 * 用在 sx：圆形展开已经开始、但新画面还没提交（画面停住）的这段时间。
 * 这段时间里动画先暂停，提交后和展开的圆一起接着播。
 */
export const beforeNavigationRevealCommitSelector = `html[${directionAttribute}="expand"]:not([${phaseAttribute}]) &`;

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
  [`${inRevealPhase} [${navigationRevealLayerAttribute}], ${inRevealPhase}:not(:has([${navigationRevealLayerAttribute}])) [${navigationRevealPageAttribute}]`]:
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
    // 整页成层时页面背景在 body 上，补上背景，淡入后与真实页面一致。
    background: "var(--user-theme-page-bg)",
  },
  // 收回：下面直接是要回去的页面，记一笔先褪回主题色，圆再缩回按钮中心。
  [`${collapse}::view-transition-old(root)`]: { animation: "none", opacity: 0 },
  [`${collapse}::view-transition-new(root)`]: { animation: "none" },
  [`${collapse}::view-transition-group(${navigationRevealLayerName})`]: {
    animation: `navigationRevealCollapse ${reveal.collapse}ms ${reveal.easing} both`,
  },
  [`${collapse}::view-transition-old(${navigationRevealLayerName})`]: {
    animation: `navigationRevealLayerFadeOut ${reveal.collapse}ms ${reveal.easing} both`,
    background: "var(--user-theme-page-bg)",
  },
  // 推入本身就是出场动画，骨架不再叠加淡入（只改时长，不会在动画结束后重播）。
  [`html[${directionAttribute}] [data-loading-fade]`]: {
    animationDuration: "0s",
  },
  [`html[${directionAttribute}]::view-transition-group(${navigationFixedLayerName}), html[${directionAttribute}]::view-transition-old(${navigationFixedLayerName}), html[${directionAttribute}]::view-transition-new(${navigationFixedLayerName})`]:
    { animation: "none" },
  // 整页圆形展开时，那一层（页面外框）比底部导航先排，不抬高的话会盖住导航。
  [`html[${directionAttribute}]::view-transition-group(${navigationFixedLayerName})`]:
    { zIndex: 1 },
  // 爪印显示正在飞的真实画面（新画面），截下来的旧画面藏起来，叠在展开的圆上面。
  [`html[${directionAttribute}]::view-transition-group(${quickRecordPawBurstLayerName}), html[${directionAttribute}]::view-transition-new(${quickRecordPawBurstLayerName})`]:
    { animation: "none", zIndex: 2 },
  [`html[${directionAttribute}]::view-transition-old(${quickRecordPawBurstLayerName})`]:
    { animation: "none", opacity: 0 },
} as const;

/** 支持 View Transitions 且未开启减弱动态效果。 */
export function canAnimateNavigation() {
  return (
    typeof document.startViewTransition === "function" &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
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
  // 最近一次带转场进入的页面（方向、圆心与目标页）；离开该页后作废，关闭时按原路退回。
  const entry = useRef<(NavigationEntry & { pathname: string }) | null>(null);

  // 新页面（通常是骨架）提交后再让浏览器截取新画面。
  useLayoutEffect(() => {
    finish.current?.();
    if (entry.current && entry.current.pathname !== pathname)
      entry.current = null;
  }, [pathname]);

  const currentEntry = useCallback(() => entry.current, []);

  /**
   * 设好方向与圆心后开始转场；update 收到 done，新画面提交后调用。
   * 收回：旧画面里给要缩回的那一层命名；展开：等新画面提交后再命名（见 done）。
   */
  const run = useCallback(
    (
      direction: NavigationDirection,
      origin: NavigationOrigin | undefined,
      options: NavigationOptions | undefined,
      update: (done: () => void) => void,
    ) => {
      const root = document.documentElement;
      root.setAttribute(directionAttribute, direction);
      if (options?.coverNavigation)
        root.setAttribute(coverNavigationAttribute, "");
      if (direction === "collapse") root.setAttribute(phaseAttribute, "old");
      if (origin) {
        root.style.setProperty(originX, `${origin.x}px`);
        root.style.setProperty(originY, `${origin.y}px`);
        root.style.setProperty(originRadius, `${coverRadius(origin)}px`);
      }
      function committed() {
        if (direction === "expand") root.setAttribute(phaseAttribute, "new");
        if (direction === "collapse") root.removeAttribute(phaseAttribute);
      }
      const transition = document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            update(() => {
              committed();
              resolve();
            });
          }),
      );
      transition.finished.finally(() => {
        root.removeAttribute(directionAttribute);
        root.removeAttribute(phaseAttribute);
        root.removeAttribute(coverNavigationAttribute);
        for (const name of [originX, originY, originRadius])
          root.style.removeProperty(name);
      });
      return transition;
    },
    [],
  );

  const start = useCallback<StartNavigation>(
    (href, direction, origin, options) => {
      if (!canAnimateNavigation()) return false;
      const target = new URL(href, window.location.href);
      if (
        target.origin !== window.location.origin ||
        target.pathname === window.location.pathname
      )
        return false;

      entry.current = { direction, origin, pathname: target.pathname };
      const transition = run(direction, origin, options, (committed) => {
        const timer = window.setTimeout(() => {
          transition.skipTransition();
          done();
        }, maxWait);
        function done() {
          window.clearTimeout(timer);
          finish.current = null;
          committed();
        }
        finish.current = done;
        if (options?.replace) router.replace(href);
        else router.push(href);
      });
      return true;
    },
    [router, run],
  );

  const revealInPage = useCallback<RevealInPage>(
    (direction, origin, update) => {
      if (!canAnimateNavigation()) return false;
      run(direction, origin, { coverNavigation: true }, (committed) => {
        flushSync(update);
        committed();
      });
      return true;
    },
    [run],
  );

  return (
    <NavigationTransitionContext.Provider value={start}>
      <NavigationEntryContext.Provider value={currentEntry}>
        <RevealInPageContext.Provider value={revealInPage}>
          <GlobalStyles styles={navigationTransitionStyles} />
          {children}
        </RevealInPageContext.Provider>
      </NavigationEntryContext.Provider>
    </NavigationTransitionContext.Provider>
  );
}

/** 取得转场入口；不在 Provider 内（测试、Storybook）时为 null，调用方原样跳转。 */
export function useNavigationTransition() {
  return useContext(NavigationTransitionContext);
}

/**
 * 返回读取当前页进入方式的函数：带转场进来时为方向与圆心（关闭时按原路退回），
 * 否则（直接打开网址、刷新后、不在 Provider 内）为 null。
 */
export function useNavigationEntry() {
  const get = useContext(NavigationEntryContext);
  return useCallback(() => get?.() ?? null, [get]);
}

/** 取得当前页里圆形展开 / 收回弹层的入口；不在 Provider 内时为 null，调用方直接更新。 */
export function useRevealInPage() {
  return useContext(RevealInPageContext);
}

/** 元素中心的视口坐标，作为圆形展开 / 收回的圆心。 */
export function elementCenter(element: Element): NavigationOrigin {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/** 圆形展开的圆心：手指 / 鼠标点下的位置；键盘触发等没有位置时用元素中心。 */
export function clickOrigin(event: MouseEvent): NavigationOrigin | undefined {
  if (event.detail > 0 && (event.clientX !== 0 || event.clientY !== 0))
    return { x: event.clientX, y: event.clientY };
  return event.currentTarget instanceof Element
    ? elementCenter(event.currentTarget)
    : undefined;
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
  replace = false,
) {
  const start = useNavigationTransition();
  return useCallback(
    (event: MouseEvent) => {
      if (!start || !isPlainLeftClick(event)) return false;
      const origin = direction === "expand" ? clickOrigin(event) : undefined;
      if (!start(href, direction, origin, replace ? { replace } : undefined))
        return false;
      event.preventDefault();
      return true;
    },
    [direction, href, replace, start],
  );
}

/**
 * 给返回 / 取消链接的 onClick：按进来的原路退回——圆形展开进来的缩回原按钮，其余向右退出。
 * 返回是否已接管；不能做动画时保持 Link 原有行为。
 */
export function useNavigationReturnClick(href: string) {
  const start = useNavigationTransition();
  const navigationEntry = useNavigationEntry();
  return useCallback(
    (event: MouseEvent) => {
      if (!start || !isPlainLeftClick(event)) return false;
      const entry = navigationEntry();
      const started =
        entry?.direction === "expand" && entry.origin
          ? start(href, "collapse", entry.origin)
          : start(href, "back");
      if (!started) return false;
      event.preventDefault();
      return true;
    },
    [href, navigationEntry, start],
  );
}
