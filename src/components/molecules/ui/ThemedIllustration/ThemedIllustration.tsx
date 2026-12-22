"use client";

import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";

import { useUserTheme } from "theme/UserThemeProvider";
import { userThemeTokens } from "theme/userThemeTokens";
import { publicAssetUrl } from "utils/publicAssetUrl";

type ThemedIllustrationProps = {
  /** 装饰性插画传空字符串。 */
  alt: string;
  /** 不含主题后缀与扩展名的路径，例如 "/assets/kura-merchant-empty/merchant_empty"。 */
  assetPath: string;
  sx?: SxProps<Theme>;
};

/** 按当前用户主题选择对应配色的位图插画。 */
export function ThemedIllustration({
  alt,
  assetPath,
  sx,
}: ThemedIllustrationProps) {
  const { themeKey } = useUserTheme();
  const { assetSuffix } = userThemeTokens[themeKey].illustration;

  return (
    <Box
      alt={alt}
      component="img"
      src={publicAssetUrl(`${assetPath}_${assetSuffix}.png`)}
      sx={sx}
    />
  );
}
