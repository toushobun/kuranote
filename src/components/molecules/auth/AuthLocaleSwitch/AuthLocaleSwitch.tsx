"use client";

import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { switchPageLocale } from "i18n/localeCookie";
import { appLocales, localeNativeNames } from "i18n/locales";
import { getCurrentLocale, translate } from "i18n/translate";
import { useLocaleSwitchCurtain } from "molecules/ui/LocaleSwitchCurtain/LocaleSwitchCurtain";
import { clickOrigin } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";

/** 登录 / 注册页底部的小语言切换（#1148）：还没有账号，只写 cookie。 */
export function AuthLocaleSwitch() {
  const currentLocale = getCurrentLocale();
  const curtain = useLocaleSwitchCurtain();

  return (
    <>
      <Stack
        aria-label={translate("settings.preferencesEntry.language")}
        component="nav"
        direction="row"
        divider={
          <Typography
            aria-hidden
            component="span"
            sx={{ color: "text.disabled" }}
          >
            ·
          </Typography>
        }
        spacing={1.5}
        sx={{ alignItems: "center", justifyContent: "center", mt: 3 }}
      >
        {appLocales.map((locale) => {
          const isCurrent = locale === currentLocale;
          return (
            <ButtonBase
              aria-current={isCurrent ? "true" : undefined}
              disabled={isCurrent}
              key={locale}
              lang={locale}
              onClick={(event) => {
                const origin = clickOrigin(event);
                if (!origin) return switchPageLocale(locale);
                void curtain
                  .open(locale, origin)
                  .then(() => switchPageLocale(locale));
              }}
              sx={{
                borderRadius: 1,
                color: isCurrent ? "text.primary" : "text.secondary",
                fontSize: "0.875rem",
                fontWeight: isCurrent ? 700 : 400,
                minHeight: 32,
                px: 0.5,
              }}
            >
              {localeNativeNames[locale]}
            </ButtonBase>
          );
        })}
      </Stack>
      {curtain.curtain}
    </>
  );
}
