"use client";

import Box from "@mui/material/Box";
import Image from "next/image";

import { useUserTheme } from "theme/UserThemeProvider";
import { userThemeTokens } from "theme/userThemeTokens";
import { translatedMessages } from "i18n/translatedMessages";

export type SearchIllustrationVariant = "guide" | "empty";

type SearchIllustrationProps = {
  variant: SearchIllustrationVariant;
};

const illustrationPrefixByVariant: Record<SearchIllustrationVariant, string> = {
  empty: "empty",
  guide: "search_illustration",
};

const illustrationAltByVariant: Record<SearchIllustrationVariant, string> =
  translatedMessages({
    empty: "sharedUi.SearchIllustration.empty",
    guide: "sharedUi.SearchIllustration.guide",
  });

export function SearchIllustration({ variant }: SearchIllustrationProps) {
  const { themeKey } = useUserTheme();
  const themeIllustration = userThemeTokens[themeKey].illustration;
  const prefix = illustrationPrefixByVariant[variant];

  return (
    <Box data-testid={`search-illustration-${variant}`} sx={rootSx}>
      <Image
        fill
        alt={illustrationAltByVariant[variant]}
        sizes="(min-width: 600px) 220px, 190px"
        src={`/assets/kura-search/${prefix}_${themeIllustration.assetSuffix}.png`}
        style={{ objectFit: "contain" }}
      />
    </Box>
  );
}

const rootSx = {
  flexShrink: 0,
  height: { xs: 150, sm: 170 },
  position: "relative",
  width: { xs: 190, sm: 220 },
};
