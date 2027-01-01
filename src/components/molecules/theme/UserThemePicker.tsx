"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import { userErrorMessages } from "internal/user";
import { useInstantSetting } from "lib/react/useInstantSetting";
import { OperationFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { useUserTheme } from "theme/UserThemeProvider";
import { designTokens } from "theme/theme";
import type { ThemeKeyAction } from "types/user";
import { translate } from "i18n/translate";

type UserThemePickerProps = {
  action: ThemeKeyAction;
};

export function UserThemePicker({ action }: UserThemePickerProps) {
  const { themeKey, setThemeKey, themeKeys, tokens } = useUserTheme();
  // 先切换界面再写库；成功 / 失败弹提示，失败回到原主题。
  const theme = useInstantSetting({
    apply: setThemeKey,
    failureMessage: userErrorMessages.themeKeyUpdateFailed,
    submit: (next) => {
      const formData = new FormData();
      formData.set("themeKey", next);
      return action({}, formData);
    },
    value: themeKey,
  });

  return (
    <>
      <Stack
        aria-busy={theme.pending}
        aria-label={translate("themeUi.UserThemePicker.title")}
        direction="row"
        role="listbox"
        sx={{
          gap: 0.75,
          maxWidth: "100%",
          overflowX: "auto",
          pb: 0.25,
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": {
            display: "none",
          },
        }}
      >
        {themeKeys.map((key) => {
          const option = tokens[key];
          const selected = key === themeKey;

          return (
            <Tooltip key={key} title={option.name}>
              <ButtonBase
                aria-label={translate("themeUi.UserThemePicker.switchTo", {
                  name: option.name,
                })}
                aria-selected={selected}
                onClick={() => void theme.change(key)}
                role="option"
                sx={{
                  alignItems: "center",
                  bgcolor: "var(--user-theme-card-bg)",
                  border: "2px solid",
                  borderColor: selected
                    ? "var(--user-theme-bottom-nav-active)"
                    : "transparent",
                  borderRadius: `${designTokens.radius.full}px`,
                  boxShadow: "var(--user-theme-card-shadow)",
                  color: selected ? "text.primary" : "text.secondary",
                  display: "inline-flex",
                  flexShrink: 0,
                  gap: 0.75,
                  minHeight: 30,
                  px: 1.25,
                  py: 0.5,
                  transition:
                    "border-color 0.2s ease, box-shadow 0.2s ease, color 0.2s ease",
                }}
              >
                <Box
                  aria-hidden="true"
                  sx={{
                    background: option.component.buttonPrimaryBg,
                    borderRadius: "50%",
                    flexShrink: 0,
                    height: 13,
                    width: 13,
                  }}
                />
                <Typography
                  component="span"
                  sx={{
                    fontSize: 12,
                    fontWeight: selected ? 700 : 500,
                    lineHeight: 1.2,
                    whiteSpace: "nowrap",
                  }}
                >
                  {option.name}
                </Typography>
              </ButtonBase>
            </Tooltip>
          );
        })}
      </Stack>

      <OperationFeedback
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        feedback={theme.feedback}
        onClose={theme.closeFeedback}
      />
    </>
  );
}
