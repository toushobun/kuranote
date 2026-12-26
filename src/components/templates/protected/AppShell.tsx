"use client";

import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import type { ReactNode } from "react";

import type {
  PickerColumns,
  TransactionColorScheme,
  UserThemeKey,
} from "internal/user";
import type { PickerColumnsAction } from "types/user";
import { BottomNavigationBar } from "organisms/navigation/BottomNavigationBar/BottomNavigationBar";
import {
  bottomNavigationLayout,
  coverBottomNavigationAttribute,
} from "organisms/navigation/bottomNavigationLayout";
import { NavigationTransitionProvider } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { PickerColumnsProvider } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import { ConfirmDialogProvider } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import { DynamicMuiThemeProvider } from "providers/DynamicMuiThemeProvider";
import { navigationRevealPageAttribute } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import { UserThemeProvider, useUserTheme } from "theme/UserThemeProvider";
import { getUserThemeCssRule } from "theme/userThemeCssVariables";
import { appZIndex } from "theme/zIndex";
import { embeddedPageSelector } from "utils/embeddedPage";

import { useScrollTopOnPathnameChange } from "./useScrollTopOnPathnameChange";

type AppShellProps = {
  canWriteTransactions?: boolean;
  children: ReactNode;
  themeKey: UserThemeKey;
  transactionColorScheme: TransactionColorScheme;
  merchantPickerColumns?: PickerColumns;
  categoryPickerColumns?: PickerColumns;
  accountPickerColumns?: PickerColumns;
  updatePickerColumnsAction?: PickerColumnsAction;
};

export function AppShell({
  canWriteTransactions = true,
  children,
  themeKey,
  transactionColorScheme,
  merchantPickerColumns,
  categoryPickerColumns,
  accountPickerColumns,
  updatePickerColumnsAction,
}: AppShellProps) {
  return (
    <UserThemeProvider
      initialThemeKey={themeKey}
      initialTransactionColorScheme={transactionColorScheme}
    >
      <DynamicMuiThemeProvider>
        <ConfirmDialogProvider>
          <PickerColumnsProvider
            initialMerchantColumns={merchantPickerColumns}
            initialCategoryColumns={categoryPickerColumns}
            initialAccountColumns={accountPickerColumns}
            updateAction={updatePickerColumnsAction}
          >
            <NavigationTransitionProvider>
              <AppShellContent canWriteTransactions={canWriteTransactions}>
                {children}
              </AppShellContent>
            </NavigationTransitionProvider>
          </PickerColumnsProvider>
        </ConfirmDialogProvider>
      </DynamicMuiThemeProvider>
    </UserThemeProvider>
  );
}

function AppShellContent({
  canWriteTransactions,
  children,
}: Pick<AppShellProps, "canWriteTransactions" | "children">) {
  const { themeKey, transactionColorScheme } = useUserTheme();
  useScrollTopOnPathnameChange();
  const cssRule = getUserThemeCssRule(themeKey, transactionColorScheme);

  return (
    <Box
      // 圆形展开 / 收回新增页面时，整页作为那一层（#1383）。
      {...{ [navigationRevealPageAttribute]: true }}
      sx={{
        minHeight: "100dvh",
        pb: bottomNavigationLayout.shellPaddingBottom,
        position: "relative",
        // 叠在记账页上的管理页没有底部导航，不留导航高度。
        [`${embeddedPageSelector} &`]: { pb: 0 },
        "&::before": {
          background:
            "radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)",
          borderRadius: "50%",
          content: '""',
          height: 260,
          opacity: 0.38,
          pointerEvents: "none",
          position: "fixed",
          right: -88,
          top: -92,
          width: 260,
          zIndex: 0,
        },
        "&::after": {
          background:
            "radial-gradient(circle, var(--user-theme-card-bg) 0%, transparent 70%)",
          borderRadius: "50%",
          bottom: 96,
          content: '""',
          height: 220,
          left: -90,
          opacity: 0.25,
          pointerEvents: "none",
          position: "fixed",
          width: 220,
          zIndex: 0,
        },
      }}
    >
      <style>{cssRule}</style>
      <Container
        component="main"
        maxWidth="md"
        sx={{
          position: "relative",
          py: 4,
          // 叠层里的管理页顶部由叠层外框决定，主区域不再额外留上边距。
          [`${embeddedPageSelector} &`]: { pt: 0 },
          zIndex: 1,
          [`&:has([${coverBottomNavigationAttribute}])`]: {
            zIndex: appZIndex.dialog,
          },
        }}
      >
        {children}
      </Container>

      <BottomNavigationBar canWriteTransactions={canWriteTransactions} />
    </Box>
  );
}
