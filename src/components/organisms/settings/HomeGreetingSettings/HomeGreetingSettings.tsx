"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { startTransition, useActionState, useCallback, useState } from "react";

import { homeGreetingSettingsMessages as messages } from "config/homeGreetingMessages";
import {
  homeGreetingHolidayCountries,
  type HomeGreetingHolidayCountry,
} from "internal/user";
import { FailureFeedbackDialog } from "molecules/ui/OperationFeedbackDialogs";
import {
  selectableOptionLabelSx,
  selectableOptionSx,
  settingOptionGroupTitleSx,
} from "theme/selectableOptionSx";
import type {
  HomeGreetingSettings as HomeGreetingSettingsValue,
  HomeGreetingSettingsAction,
} from "types/user";

type HomeGreetingSettingsProps = {
  action: HomeGreetingSettingsAction;
  initialSettings: HomeGreetingSettingsValue;
};

function toFormData(settings: HomeGreetingSettingsValue) {
  const formData = new FormData();
  formData.set("enabled", String(settings.enabled));
  settings.holidayCountries.forEach((country) =>
    formData.append("holidayCountries", country),
  );
  return formData;
}

/** 首页问候语：启用开关与节日国家。改动立即显示并保存，失败时回到保存前的状态。 */
export function HomeGreetingSettings({
  action,
  initialSettings,
}: HomeGreetingSettingsProps) {
  const [settings, setSettings] = useState(initialSettings);
  const [isErrorOpen, setIsErrorOpen] = useState(false);
  const trackedAction = useCallback<HomeGreetingSettingsAction>(
    async (previousState, formData) => {
      const nextState = await action(previousState, formData);
      if (nextState.error) {
        setIsErrorOpen(true);
        setSettings(previousState.settings ?? initialSettings);
        return { ...nextState, settings: previousState.settings };
      }
      return nextState;
    },
    [action, initialSettings],
  );
  const [state, formAction] = useActionState(trackedAction, {
    settings: initialSettings,
  });

  const save = (next: HomeGreetingSettingsValue) => {
    setSettings(next);
    startTransition(() => formAction(toFormData(next)));
  };

  const toggleCountry = (country: HomeGreetingHolidayCountry) => {
    const selected = settings.holidayCountries.includes(country);
    save({
      ...settings,
      holidayCountries: homeGreetingHolidayCountries.filter((item) =>
        item === country ? !selected : settings.holidayCountries.includes(item),
      ),
    });
  };

  return (
    <>
      <Stack spacing={1.5}>
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <Typography component="h3" sx={settingOptionGroupTitleSx}>
            {messages.enabled}
          </Typography>
          <Switch
            checked={settings.enabled}
            onChange={(event) =>
              save({ ...settings, enabled: event.target.checked })
            }
            slotProps={{ input: { "aria-label": messages.enabled } }}
          />
        </Stack>

        {settings.enabled ? (
          <Stack spacing={1}>
            <Typography component="h3" sx={settingOptionGroupTitleSx}>
              {messages.holidays}
            </Typography>
            {homeGreetingHolidayCountries.map((country) => {
              const selected = settings.holidayCountries.includes(country);
              return (
                <ButtonBase
                  aria-pressed={selected}
                  key={country}
                  onClick={() => toggleCountry(country)}
                  sx={selectableOptionSx(selected)}
                >
                  <Typography component="span" sx={selectableOptionLabelSx}>
                    {messages.countries[country]}
                  </Typography>
                  {selected ? (
                    <CheckRoundedIcon aria-hidden color="primary" />
                  ) : null}
                </ButtonBase>
              );
            })}
          </Stack>
        ) : null}
      </Stack>

      <FailureFeedbackDialog
        description={state.error}
        onClose={() => setIsErrorOpen(false)}
        open={isErrorOpen}
        title={messages.errorTitle}
      />
    </>
  );
}
