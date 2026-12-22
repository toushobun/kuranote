import { mainPageGutterX } from "templates/layout/mainPageGutter";

export const dashboardHeroLayout = {
  backgroundHeight: { xs: 238, sm: 270 },
  containerBorderRadius: { xs: 0, sm: 0 },
  containerPadding: { ...mainPageGutterX, sm: 1.2 },
  greetingFontSize: { xs: 15, sm: 17 },
  greetingPaddingLeft: { xs: 4.4, sm: 3.6 },
  greetingSpacing: 1.4,
  overlayOpacity: 0.5,
  overlayWidth: "55%",
  subtitleFontSize: { xs: 12, sm: 13 },
  titleFontSize: { xs: 28, sm: 33 },
  welcomeHeight: { xs: 178, sm: 205 },
  welcomeMaxWidth: { xs: "62%", sm: "64%" },
  welcomePaddingLeft: { xs: 2.2, sm: 2.8 },
  welcomePaddingRight: { xs: 0.5, sm: 0.8 },
  welcomePaddingTop: { xs: 2.8, sm: 3.2 },
} as const;
