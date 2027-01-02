import Box from "@mui/material/Box";
import GlobalStyles from "@mui/material/GlobalStyles";
import Stack from "@mui/material/Stack";
import type { ReactNode } from "react";

import { PageBackButton } from "atoms/ui/PageBackButton/PageBackButton";
import {
  neutralPageSurfaceAttribute,
  neutralPageSurfaceGlobalStyles,
  neutralPageSurfaceSx,
} from "theme/neutralPageSurface";
import { statusBarBlurClearance } from "theme/statusBarBlur";
import { designTokens } from "theme/theme";
import { embeddedPageSelector } from "utils/embeddedPage";

import { mainPageGutterInsetSx, mainPageGutterX } from "./mainPageGutter";
import { PageHeader } from "./PageHeader";
import { PageShell } from "./PageShell";
import { SettingsStickyHeader } from "./SettingsStickyHeader";
import { fullViewportPageBackgroundSx } from "./fullViewportPageBackgroundSx";
import { createStickyPageHeaderSx } from "./stickyPageHeaderSx";

type SettingsPageBack = {
  href: string;
  label: string;
};

type SettingsPageLayoutProps = {
  action?: ReactNode;
  back?: SettingsPageBack;
  children: ReactNode;
  /** 传入时代替标题行，如多选时的「× 已选 N 个 / 全选」（#1327）。 */
  header?: ReactNode;
  /** 列表页传 true：标题行（与 toolbar）固定在页面顶部。 */
  stickyHeader?: boolean;
  title: ReactNode;
  /** 标题行下方跟着一起固定的一排，如搜索框、支出/收入切换。只在 stickyHeader 时使用。 */
  toolbar?: ReactNode;
};

// 「我的」一级页面与各级子页面共用的页面骨架：统一页面背景、内容宽度、头部样式与头部下方间距。
export function SettingsPageLayout({
  action,
  back,
  children,
  header,
  stickyHeader = false,
  title,
  toolbar,
}: SettingsPageLayoutProps) {
  const headerRow = header ?? (
    <PageHeader
      action={action}
      leading={
        back ? (
          <PageBackButton aria-label={back.label} href={back.href} />
        ) : null
      }
      title={title}
      variant="compact"
    />
  );

  return (
    <Box
      {...{ [neutralPageSurfaceAttribute]: "neutral" }}
      sx={neutralPageSurfaceSx}
    >
      <GlobalStyles styles={neutralPageSurfaceGlobalStyles} />
      <Box
        aria-hidden="true"
        data-testid="settings-page-background"
        sx={fullViewportPageBackgroundSx}
      />
      <PageShell maxWidth="xs" sx={settingsPageShellSx}>
        <Stack spacing={{ xs: 2, sm: 2.5 }} useFlexGap>
          {stickyHeader ? (
            <SettingsStickyHeader
              sx={[settingsStickyHeaderSx, settingsStickyHeaderBleedSx]}
            >
              {headerRow}
              {toolbar}
            </SettingsStickyHeader>
          ) : (
            headerRow
          )}
          {children}
        </Stack>
      </PageShell>
    </Box>
  );
}

// 手机上顶栏贴近状态栏，只避开 App 模式状态栏下的模糊带（同记账页顶栏）。
const settingsPagePaddingTop = {
  sm: "32px",
  xs: `max(8px, ${statusBarBlurClearance})`,
};

const settingsPageShellSx = {
  // 手机上抵消 AppShell 主区域的上边距，顶栏位置只由这里决定。
  mt: { xs: -4, sm: 0 },
  [`${embeddedPageSelector} &`]: { mt: 0 },
  pb: { xs: 3, sm: 5 },
  pt: settingsPagePaddingTop,
  ...mainPageGutterInsetSx,
  px: { xs: 0 },
};

// 头部右侧「新增」按钮的统一样式，配合 size="small" 使用。
export const settingsPageActionButtonSx = {
  borderRadius: `${designTokens.radius.full}px`,
  px: { xs: 1.5, sm: 2.5 },
  whiteSpace: "nowrap",
} as const;

const settingsStickyHeaderTop = {
  sm: `calc(env(safe-area-inset-top, 0px) + ${settingsPagePaddingTop.sm})`,
  xs: `calc(env(safe-area-inset-top, 0px) + ${settingsPagePaddingTop.xs})`,
};

// 页面背景是铺满窗口的固定渐变：固定的一排只画窗口顶部那一段，与背后的渐变接上。
const pageBackgroundSlice = {
  backgroundImage: "var(--user-theme-page-bg)",
  backgroundRepeat: "no-repeat",
  backgroundSize: "100% 100lvh",
} as const;

const settingsStickyHeaderSx = createStickyPageHeaderSx({
  background: {
    ...pageBackgroundSlice,
    backgroundPosition: {
      sm: `0 calc(-1 * ${settingsStickyHeaderTop.sm})`,
      xs: `0 calc(-1 * ${settingsStickyHeaderTop.xs})`,
    },
  },
  coverBackground: { ...pageBackgroundSlice, backgroundPosition: "0 0" },
  top: settingsStickyHeaderTop,
});

// 底色向两侧多铺出一段，卡片阴影滚到下面时不从两边露出来。
const settingsStickyHeaderBleedSx = {
  mx: { xs: -mainPageGutterX.xs, sm: -2 },
  px: { xs: mainPageGutterX.xs, sm: 2 },
} as const;
