"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import { keyframes } from "@mui/material/styles";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { flushSync } from "react-dom";

import { KuraIcon, type KuraIconName } from "atoms/icons";
import {
  bottomNavigationRouteGroups,
  routePaths,
  transactionsNewEntryHref,
} from "config/paths";
import { getTransactionReturnTo } from "lib/navigation/transactionReturnTo";
import { BottomNavButton } from "molecules/navigation/BottomNavButton";
import { BottomNavigationIndicator } from "organisms/navigation/BottomNavigationIndicator/BottomNavigationIndicator";
import { QuickRecordPawBurst } from "organisms/navigation/QuickRecordPawBurst/QuickRecordPawBurst";
import {
  duringNavigationRevealSelector,
  elementCenter,
  canAnimateNavigation,
  isPlainLeftClick,
  navigationFixedLayerName,
  useNavigationTransition,
} from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import type { NavigationDirection } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { designTokens } from "theme/theme";
import { embeddedPageSelector } from "utils/embeddedPage";

import {
  bottomNavigationLayout,
  quickRecordButtonAttribute,
} from "../bottomNavigationLayout";

const transactionEditPathPattern = /^\/transactions\/[^/]+\/edit$/;
const settingsSectionPaths = [
  routePaths.accounts,
  routePaths.categories,
  routePaths.ledgers,
  routePaths.merchants,
  routePaths.settings,
];

/** 导航从左到右的顺序，决定切换时页面往哪边滑。 */
const bottomNavigationOrder = [
  ...bottomNavigationRouteGroups.left,
  ...bottomNavigationRouteGroups.right,
].map((route): string => route.href);

function isTransactionFormPath(pathname: string) {
  return (
    pathname === routePaths.transactionsNew ||
    transactionEditPathPattern.test(pathname)
  );
}

function isBottomNavSelected(pathname: string, href: string) {
  if (isTransactionFormPath(pathname)) return false;

  if (href === routePaths.settings) {
    return settingsSectionPaths.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

/** 从当前页切到目标标签时页面滑动的方向；当前不在任何标签下或是同一标签时不滑动。 */
function tabSlideDirection(
  pathname: string,
  href: string,
): NavigationDirection | null {
  const from = bottomNavigationOrder.findIndex((tab) =>
    isBottomNavSelected(pathname, tab),
  );
  const to = bottomNavigationOrder.indexOf(href);
  if (from < 0 || to < 0 || from === to) return null;
  return to > from ? "tabRight" : "tabLeft";
}

const bottomNavigationIconNames = {
  [routePaths.dashboard]: "home",
  [routePaths.settings]: "profile",
  [routePaths.statistics]: "statistics",
  [routePaths.transactions]: "transactions",
} as const satisfies Record<string, KuraIconName>;

const quickRecordPress = designTokens.motion.quickRecordPress;

// 按下像果冻一样压扁变暗，松手时用回弹曲线弹回，让主按钮有明确的触感反馈。
const quickRecordPressSx = {
  transformOrigin: "50% 100%",
  transition: `transform ${quickRecordPress.release}ms ${designTokens.motion.bottomNavigationIndicator.spring}, filter ${quickRecordPress.release}ms ease`,
  "&:active": {
    bgcolor: "transparent",
    boxShadow: "none",
    filter: "brightness(0.92)",
    outline: "none",
    transform: `scale(${quickRecordPress.squashX}, ${quickRecordPress.squashY})`,
    transition: `transform ${quickRecordPress.press}ms ease-out, filter ${quickRecordPress.press}ms ease-out`,
  },
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
    "&:active": { transform: "none", transition: "none" },
  },
} as const;

// 松手后果冻式回弹：先压扁、再拉高、最后轻轻落回（以底部为中心）。
const quickRecordBounce = keyframes`
  0% { transform: translateX(-50%) scale(${quickRecordPress.squashX}, ${quickRecordPress.squashY}); }
  35% { transform: translateX(-50%) scale(0.92, 1.1); }
  65% { transform: translateX(-50%) scale(1.04, 0.97); }
  100% { transform: translateX(-50%) scale(1, 1); }
`;

const quickRecordIconSx = {
  bottom: "2px",
  left: "50%",
  pointerEvents: "none",
  position: "absolute",
  transform: "translateX(-50%)",
  transformOrigin: "50% 100%",
} as const;

const quickRecordBouncingSx = {
  ...quickRecordIconSx,
  animation: `${quickRecordBounce} ${quickRecordPress.bounce}ms ease-out`,
} as const;

export function BottomNavigationBar({
  canWriteTransactions = true,
}: {
  canWriteTransactions?: boolean;
}) {
  const currentPathname = usePathname();
  // 点了导航先切到目标页的选中状态：服务器慢或骨架还没预读到时，
  // 用户也能立刻看到点成功了。跳转完成（地址变了）后回到按实际地址判断。
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [lastPathname, setLastPathname] = useState(currentPathname);
  if (lastPathname !== currentPathname) {
    setLastPathname(currentPathname);
    setPendingHref(null);
  }
  const pathname = pendingHref ?? currentPathname;
  const selectedHref =
    bottomNavigationOrder.find((href) => isBottomNavSelected(pathname, href)) ??
    null;
  // 每点一次记账按钮迸一圈爪印；飞完后移除。
  const [pawBurstId, setPawBurstId] = useState<number | null>(null);
  const startNavigation = useNavigationTransition();
  const router = useRouter();
  // 点记账按钮后等回弹和爪印播一小段再展开；等待期间再点不重复跳转。
  const launchTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (launchTimer.current !== null)
        window.clearTimeout(launchTimer.current);
    },
    [],
  );
  const quickRecordHref = transactionsNewEntryHref({
    method: "merchant",
    // 关闭记一笔后回到当前页面（#1373）。
    returnTo: getTransactionReturnTo(currentPathname),
  });

  // 带转场的跳转：先同步切到目标的选中状态（被截进转场画面），再开始动画。
  // 不能做动画时什么都不拦，交给 Link 原样跳转（onNavigate 仍会切选中状态）。
  function navigateWithTransition(
    event: MouseEvent<HTMLElement>,
    href: string,
    pendingTarget: string,
    direction: NavigationDirection | null,
  ) {
    if (!startNavigation || !direction || !isPlainLeftClick(event)) return;
    if (direction === "expand") {
      launchQuickRecord(event, href, pendingTarget);
      return;
    }
    flushSync(() => setPendingHref(pendingTarget));
    if (startNavigation(href, direction)) event.preventDefault();
  }

  // 记一笔：先果冻回弹、迸出爪印，稍等一下再从按钮中心展开（记一笔盖住整屏，连底部导航一起盖住）。
  function launchQuickRecord(
    event: MouseEvent<HTMLElement>,
    href: string,
    pendingTarget: string,
  ) {
    if (!startNavigation || !canAnimateNavigation()) return;
    event.preventDefault();
    if (launchTimer.current !== null) return;
    const origin = elementCenter(event.currentTarget);
    flushSync(() => {
      setPendingHref(pendingTarget);
      setPawBurstId((id) => (id ?? 0) + 1);
    });
    launchTimer.current = window.setTimeout(() => {
      launchTimer.current = null;
      if (!startNavigation(href, "expand", origin, { coverNavigation: true }))
        router.push(href);
    }, quickRecordPress.launchDelay);
  }

  return (
    <Paper
      elevation={0}
      onContextMenu={(event) => event.preventDefault()}
      sx={{
        backdropFilter: "blur(20px)",
        bgcolor: "var(--user-theme-nav-bg)",
        borderRadius: 0,
        borderTop: "1px solid var(--user-theme-nav-border)",
        bottom: 0,
        boxShadow: "0 -8px 24px var(--user-theme-fab-shadow)",
        left: 0,
        overflow: "visible",
        pb: bottomNavigationLayout.safeAreaPaddingBottom,
        position: "fixed",
        right: 0,
        // 推入切页时底部导航单独成层、固定不动。
        viewTransitionName: navigationFixedLayerName,
        [duringNavigationRevealSelector]: { viewTransitionName: "none" },
        WebkitBackdropFilter: "blur(20px)",
        zIndex: bottomNavigationLayout.navigationZIndex,
        // 长按按钮不弹出「存储图像」、链接预览等系统菜单，也不选中文字。
        userSelect: "none",
        WebkitTouchCallout: "none",
        WebkitUserSelect: "none",
        // 叠在记账页上的管理页不显示底部导航，避免在叠层里跳去别的主页面。
        [`${embeddedPageSelector} &`]: { display: "none" },
      }}
    >
      <Container maxWidth="md">
        <Stack
          component="nav"
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-around",
            minHeight: 64,
            overflow: "visible",
            position: "relative",
            py: 0.75,
          }}
        >
          <BottomNavigationIndicator selectedHref={selectedHref} />
          {bottomNavigationRouteGroups.left.map((route) => (
            <BottomNavButton
              href={route.href}
              icon={
                <KuraIcon
                  decorative
                  name={bottomNavigationIconNames[route.href]}
                  size="sm"
                />
              }
              key={route.href}
              label={route.label}
              onClick={(event) =>
                navigateWithTransition(
                  event,
                  route.href,
                  route.href,
                  tabSlideDirection(currentPathname, route.href),
                )
              }
              onNavigate={() => setPendingHref(route.href)}
              selected={route.href === selectedHref}
            />
          ))}
          {canWriteTransactions ? (
            <Button
              aria-label="新增记录"
              component={Link}
              disableFocusRipple
              disableRipple
              href={quickRecordHref}
              onClick={(event) =>
                navigateWithTransition(
                  event,
                  quickRecordHref,
                  routePaths.transactionsNew,
                  "expand",
                )
              }
              {...{ [quickRecordButtonAttribute]: true }}
              onNavigate={() => setPendingHref(routePaths.transactionsNew)}
              variant="text"
              sx={{
                WebkitTapHighlightColor: "transparent",
                alignItems: "center",
                bgcolor: "transparent",
                borderRadius: 0,
                boxShadow: "none",
                display: "inline-flex",
                height: 56,
                justifyContent: "center",
                minWidth: 0,
                overflow: "visible",
                p: 0,
                position: "relative",
                width: 56,
                "& .MuiTouchRipple-root": {
                  display: "none",
                },
                ...quickRecordPressSx,
                "&:focus, &:focus-visible": {
                  bgcolor: "transparent",
                  boxShadow: "none",
                  outline: "none",
                },
                "@media (hover: hover)": {
                  "&:hover": {
                    bgcolor: "transparent",
                    boxShadow: "none",
                    filter: "brightness(1.04)",
                    outline: "none",
                  },
                },
              }}
            >
              <KuraIcon
                decorative
                name="quickRecord"
                size={84}
                key={pawBurstId ?? "idle"}
                sx={
                  pawBurstId === null
                    ? quickRecordIconSx
                    : quickRecordBouncingSx
                }
              />
              {pawBurstId === null ? null : (
                <QuickRecordPawBurst
                  key={pawBurstId}
                  onDone={() => setPawBurstId(null)}
                />
              )}
            </Button>
          ) : (
            <Box aria-hidden="true" sx={{ height: 56, width: 56 }} />
          )}
          {bottomNavigationRouteGroups.right.map((route) => (
            <BottomNavButton
              href={route.href}
              icon={
                <KuraIcon
                  decorative
                  name={bottomNavigationIconNames[route.href]}
                  size="sm"
                />
              }
              key={route.href}
              label={route.label}
              onClick={(event) =>
                navigateWithTransition(
                  event,
                  route.href,
                  route.href,
                  tabSlideDirection(currentPathname, route.href),
                )
              }
              onNavigate={() => setPendingHref(route.href)}
              selected={route.href === selectedHref}
            />
          ))}
        </Stack>
      </Container>
    </Paper>
  );
}
