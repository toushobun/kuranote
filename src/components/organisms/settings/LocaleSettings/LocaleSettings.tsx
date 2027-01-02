"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { switchPageLocale } from "i18n/localeCookie";
import { appLocales, localeNativeNames, type AppLocale } from "i18n/locales";
import { getCurrentLocale } from "i18n/translate";
import { userErrorMessages } from "internal/user";
import { useInstantSetting } from "lib/react/useInstantSetting";
import { OperationFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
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
  const setting = useInstantSetting({
    apply: setLocale,
    failureMessage: userErrorMessages.localeUpdateFailed,
    submit: async (next) => {
      const formData = new FormData();
      formData.set("locale", next);
      const result = await action({}, formData);
      if (!result.error) switchPageLocale(next);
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
              onClick={() => void setting.change(option)}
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
    </>
  );
}
