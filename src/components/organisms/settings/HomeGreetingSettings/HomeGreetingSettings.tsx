"use client";

import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { translate } from "i18n/translate";
import {
  homeGreetingHolidayCountries,
  userErrorMessages,
  type HomeGreetingHolidayCountry,
} from "internal/user";
import { useInstantSetting } from "lib/react/useInstantSetting";
import { OperationFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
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
  // 改动立即显示再写库；成功 / 失败弹提示，失败回到保存前。
  const greeting = useInstantSetting({
    apply: setSettings,
    failureMessage: userErrorMessages.homeGreetingSettingsUpdateFailed,
    submit: (next) => action({}, toFormData(next)),
    value: settings,
  });

  const toggleCountry = (country: HomeGreetingHolidayCountry) => {
    const selected = settings.holidayCountries.includes(country);
    void greeting.change({
      ...settings,
      holidayCountries: homeGreetingHolidayCountries.filter((item) =>
        item === country ? !selected : settings.holidayCountries.includes(item),
      ),
    });
  };

  return (
    <>
      <Stack aria-busy={greeting.pending} spacing={1.5}>
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <Typography component="h3" sx={settingOptionGroupTitleSx}>
            {translate("homeGreeting.settings.enabled")}
          </Typography>
          <Switch
            checked={settings.enabled}
            onChange={(event) =>
              void greeting.change({
                ...settings,
                enabled: event.target.checked,
              })
            }
            slotProps={{
              input: {
                "aria-label": translate("homeGreeting.settings.enabled"),
              },
            }}
          />
        </Stack>

        {settings.enabled ? (
          <Stack spacing={1}>
            <Typography component="h3" sx={settingOptionGroupTitleSx}>
              {translate("homeGreeting.settings.holidays")}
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
                    {translate(`homeGreeting.settings.countries.${country}`)}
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

      <OperationFeedback
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        feedback={greeting.feedback}
        onClose={greeting.closeFeedback}
      />
    </>
  );
}
