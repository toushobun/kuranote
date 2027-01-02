import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { LocaleProvider } from "i18n/LocaleProvider";
import { defaultLocale } from "i18n/locales";
import { localeMessages } from "i18n/server/localeMessages";
import { getRequestLocale } from "i18n/server/requestLocale";
import { AppProviders } from "providers/AppProviders";
import { localeFontFamilyCss } from "theme/typographyTokens";
import { getUserThemeCssRule } from "theme/userThemeCssVariables";
import { userThemeCookieName } from "theme/userThemeStorage";
import { defaultUserThemeKey, isUserThemeKey } from "theme/userThemeTokens";
import { embeddedPageInitScript } from "utils/embeddedPage";

type RootLayoutShellProps = {
  children: ReactNode;
};

export async function RootLayoutShell({ children }: RootLayoutShellProps) {
  const cookieStore = await cookies();
  const themeCookieValue = cookieStore.get(userThemeCookieName)?.value;
  const themeKey =
    themeCookieValue && isUserThemeKey(themeCookieValue)
      ? themeCookieValue
      : null;
  const cssRule = getUserThemeCssRule(themeKey ?? defaultUserThemeKey);
  const locale = getRequestLocale();

  return (
    <html
      lang={locale}
      data-user-theme={themeKey ?? defaultUserThemeKey}
      suppressHydrationWarning
    >
      <head>
        {/* Cookie 仅作为公开页面的首屏回退；受保护页面由 AppShell 的数据库主题规则覆盖。 */}
        <style>{cssRule + localeFontFamilyCss}</style>
        {/* 叠在记账页上的管理页（iframe）首屏前就隐藏底部导航。 */}
        <script dangerouslySetInnerHTML={{ __html: embeddedPageInitScript }} />
      </head>
      <body>
        <div
          id="app-root"
          style={{
            paddingTop: "var(--app-safe-area-inset-top)",
          }}
        >
          <LocaleProvider
            locale={locale}
            messages={
              locale === defaultLocale ? undefined : localeMessages[locale]
            }
          >
            <AppRouterCacheProvider>
              <AppProviders>{children}</AppProviders>
            </AppRouterCacheProvider>
          </LocaleProvider>
        </div>
      </body>
    </html>
  );
}
