"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import {
  PendingSpinner,
  switchPendingSpinnerSx,
} from "atoms/ui/PendingSpinner/PendingSpinner";
import { homeGreetingSettingsMessages as messages } from "config/homeGreetingMessages";
import {
  homeGreetingHolidayCountries,
  userErrorMessages,
  type HomeGreetingHolidayCountry,
} from "internal/user";
import { useInstantSetting } from "lib/react/useInstantSetting";
import { ActionFailureFeedback } from "molecules/ui/OperationFeedbackDialogs";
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

const enabledTarget = "enabled";

/** 首页问候语：启用开关与节日国家。改动立即显示并保存，失败时回到保存前的状态。 */
export function HomeGreetingSettings({
  action,
  initialSettings,
}: HomeGreetingSettingsProps) {
  const [settings, setSettings] = useState(initialSettings);
  // 改动立即显示再写库；保存中在改动的开关 / 国家旁显示小转圈，失败回到保存前。
  const greeting = useInstantSetting({
    apply: setSettings,
    failureMessage: userErrorMessages.homeGreetingSettingsUpdateFailed,
    submit: (next) => action({}, toFormData(next)),
    value: settings,
  });

  const toggleCountry = (country: HomeGreetingHolidayCountry) => {
    const selected = settings.holidayCountries.includes(country);
    void greeting.change(
      {
        ...settings,
        holidayCountries: homeGreetingHolidayCountries.filter((item) =>
          item === country
            ? !selected
            : settings.holidayCountries.includes(item),
        ),
      },
      country,
    );
  };

  return (
    <>
      <Stack aria-busy={greeting.pending} spacing={1.5}>
        <Stack direction="row" sx={{ alignItems: "center" }}>
          <Typography
            component="h3"
            sx={{ ...settingOptionGroupTitleSx, flex: 1 }}
          >
            {messages.enabled}
          </Typography>
          <PendingSpinner
            pending={greeting.pendingTarget === enabledTarget}
            sx={switchPendingSpinnerSx}
          />
          <Switch
            checked={settings.enabled}
            onChange={(event) =>
              void greeting.change(
                { ...settings, enabled: event.target.checked },
                enabledTarget,
              )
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
                  <PendingSpinner
                    color="primary"
                    pending={greeting.pendingTarget === country}
                    size={20}
                  >
                    {selected ? (
                      <CheckRoundedIcon aria-hidden color="primary" />
                    ) : null}
                  </PendingSpinner>
                </ButtonBase>
              );
            })}
          </Stack>
        ) : null}
      </Stack>

      <ActionFailureFeedback
        state={greeting.failure}
        title={messages.errorTitle}
      />
    </>
  );
}
