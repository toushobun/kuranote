"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { KuraIcon, type KuraIconName } from "atoms/icons";
import {
  bottomNavigationRouteGroups,
  routePaths,
  transactionsNewEntryHref,
} from "config/paths";
import { getTransactionReturnTo } from "lib/navigation/transactionReturnTo";
import { BottomNavButton } from "molecules/navigation/BottomNavButton";
import { navigationFixedLayerName } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { designTokens } from "theme/theme";
import { embeddedPageSelector } from "utils/embeddedPage";

import { bottomNavigationLayout } from "../bottomNavigationLayout";

const transactionEditPathPattern = /^\/transactions\/[^/]+\/edit$/;
const settingsSectionPaths = [
  routePaths.accounts,
  routePaths.categories,
  routePaths.ledgers,
  routePaths.merchants,
  routePaths.settings,
];

const bottomNavigationIconNames = {
  [routePaths.dashboard]: "home",
  [routePaths.settings]: "profile",
  [routePaths.statistics]: "statistics",
  [routePaths.transactions]: "transactions",
} as const satisfies Record<string, KuraIconName>;

const quickRecordPress = designTokens.motion.quickRecordPress;

// 按下立即缩小变暗，松手时用略带回弹的曲线恢复，让主按钮有明确的触感反馈。
const quickRecordPressSx = {
  transition: `transform ${quickRecordPress.release}ms cubic-bezier(0.34, 1.56, 0.64, 1), filter ${quickRecordPress.release}ms ease`,
  "&:active": {
    bgcolor: "transparent",
    boxShadow: "none",
    filter: "brightness(0.92)",
    outline: "none",
    transform: `scale(${quickRecordPress.scale})`,
    transition: `transform ${quickRecordPress.press}ms ease-out, filter ${quickRecordPress.press}ms ease-out`,
  },
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
    "&:active": { transform: "none", transition: "none" },
  },
} as const;

const quickRecordIconSx = {
  bottom: "2px",
  left: "50%",
  pointerEvents: "none",
  position: "absolute",
  transform: "translateX(-50%)",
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
  const isTransactionFormPage =
    pathname === routePaths.transactionsNew ||
    transactionEditPathPattern.test(pathname);
  const isBottomNavSelected = (href: string) => {
    if (isTransactionFormPage) return false;

    if (href === routePaths.settings) {
      return settingsSectionPaths.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`),
      );
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <Paper
      elevation={0}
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
        WebkitBackdropFilter: "blur(20px)",
        zIndex: bottomNavigationLayout.navigationZIndex,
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
            py: 0.75,
          }}
        >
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
              onNavigate={() => setPendingHref(route.href)}
              selected={isBottomNavSelected(route.href)}
            />
          ))}
          {canWriteTransactions ? (
            <Button
              aria-label="新增记录"
              component={Link}
              disableFocusRipple
              disableRipple
              // 关闭记一笔后回到当前页面（#1373）。
              href={transactionsNewEntryHref({
                method: "merchant",
                returnTo: getTransactionReturnTo(currentPathname),
              })}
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
                sx={quickRecordIconSx}
              />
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
              onNavigate={() => setPendingHref(route.href)}
              selected={isBottomNavSelected(route.href)}
            />
          ))}
        </Stack>
      </Container>
    </Paper>
  );
}
