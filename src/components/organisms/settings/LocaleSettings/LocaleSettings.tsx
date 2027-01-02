"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRef, useState } from "react";

import { switchPageLocale } from "i18n/localeCookie";
import { appLocales, localeNativeNames, type AppLocale } from "i18n/locales";
import { getCurrentLocale } from "i18n/translate";
import { userErrorMessages } from "internal/user";
import { useInstantSetting } from "lib/react/useInstantSetting";
import { useLocaleSwitchCurtain } from "molecules/ui/LocaleSwitchCurtain/LocaleSwitchCurtain";
import { OperationFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import {
  clickOrigin,
  type NavigationOrigin,
} from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import {
  selectableOptionLabelSx,
  selectableOptionSx,
} from "theme/selectableOptionSx";
import type { LocaleAction } from "types/user";

type LocaleSettingsProps = {
  action: LocaleAction;
};

/** 界面语言（#1148）：存进账号后整页重新加载成新语言。 */
export function LocaleSettings({ action }: LocaleSettingsProps) {
  const [locale, setLocale] = useState<AppLocale>(getCurrentLocale);
  const curtain = useLocaleSwitchCurtain();
  const originRef = useRef<NavigationOrigin | undefined>(undefined);
  const setting = useInstantSetting({
    apply: setLocale,
    failureMessage: userErrorMessages.localeUpdateFailed,
    submit: async (next) => {
      // 保存的同时幕布扩散开，盖满后再整页换语言；保存失败就收起幕布。
      const covered = originRef.current
        ? curtain.open(next, originRef.current)
        : Promise.resolve();
      const formData = new FormData();
      formData.set("locale", next);
      const result = await action({}, formData);
      if (result.error) {
        curtain.close();
        return result;
      }
      await covered;
      switchPageLocale(next);
      return result;
    },
    value: locale,
  });

  return (
    <>
      <Stack aria-busy={setting.pending} spacing={1}>
        {appLocales.map((option) => {
          const isSelected = option === locale;
          return (
            <ButtonBase
              aria-pressed={isSelected}
              key={option}
              onClick={(event) => {
                originRef.current = clickOrigin(event);
                void setting.change(option);
              }}
              sx={selectableOptionSx(isSelected)}
            >
              <Typography
                component="span"
                lang={option}
                sx={selectableOptionLabelSx}
              >
                {localeNativeNames[option]}
              </Typography>
              {isSelected ? (
                <CheckRoundedIcon aria-hidden color="primary" />
              ) : null}
            </ButtonBase>
          );
        })}
      </Stack>

      <OperationFeedback
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        feedback={setting.feedback}
        onClose={setting.closeFeedback}
      />
      {curtain.curtain}
    </>
  );
}
