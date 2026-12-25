import WbSunnyRoundedIcon from "@mui/icons-material/WbSunnyRounded";
import Box from "@mui/material/Box";
import GlobalStyles from "@mui/material/GlobalStyles";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { greetingFontFaceStyles } from "theme/greetingFontFace";
import {
  typographyFontFamilies,
  typographyStyles,
} from "theme/typographyTokens";

import { dashboardHeroLayout as heroLayout } from "./dashboardLayout";

/** emoji 为 null 时显示小太阳图标（没有账本时的提示语）。 */
type DashboardGreetingText = {
  emoji: string | null;
  subtitle: string;
  title: string;
};

const primaryText = "var(--user-theme-balance-text)";
const secondaryText = "var(--user-theme-secondary-text)";

/**
 * 首页问候语（大标题 + 小标题），首页与首页加载画面共用。
 * text 为 null 时只占位不显示；hidden 时保留位置但看不见。
 */
export function DashboardGreeting({
  hidden = false,
  text,
}: {
  hidden?: boolean;
  text: DashboardGreetingText | null;
}) {
  return (
    <>
      <GlobalStyles styles={greetingFontFaceStyles} />
      <Stack
        aria-hidden={hidden || undefined}
        spacing={heroLayout.greetingSpacing}
        sx={{
          flex: 1,
          justifyContent: "center",
          pl: heroLayout.greetingPaddingLeft,
          visibility: hidden ? "hidden" : "visible",
        }}
      >
        {text ? (
          <>
            <Box sx={{ alignItems: "center", display: "flex", gap: 0.5 }}>
              <Typography
                sx={{
                  ...typographyStyles.cardTitle,
                  color: primaryText,
                  fontFamily: typographyFontFamilies.greeting,
                  fontSize: heroLayout.greetingFontSize,
                  textShadow: "0 1px 8px var(--user-theme-card-bg)",
                }}
              >
                {text.title}
              </Typography>
              {text.emoji ? (
                <Typography
                  component="span"
                  sx={{ fontSize: heroLayout.greetingFontSize, lineHeight: 1 }}
                >
                  {text.emoji}
                </Typography>
              ) : (
                <WbSunnyRoundedIcon
                  sx={{
                    color: "warning.main",
                    fontSize: heroLayout.greetingFontSize,
                  }}
                />
              )}
            </Box>
            <Typography
              sx={{
                ...typographyStyles.body,
                color: secondaryText,
                fontFamily: typographyFontFamilies.greeting,
                fontSize: heroLayout.subtitleFontSize,
                textShadow: "0 1px 8px var(--user-theme-card-bg)",
              }}
            >
              {text.subtitle}
            </Typography>
          </>
        ) : null}
      </Stack>
    </>
  );
}
