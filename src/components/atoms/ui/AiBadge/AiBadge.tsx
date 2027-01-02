import Box from "@mui/material/Box";
import type { Theme } from "@mui/material/styles";

import { translate } from "i18n/translate";
import { designTokens } from "theme/theme";

/** 跟在名字后的「AI」小标：这条记录 / 操作是该成员的 AI（API 令牌）代为完成的。 */
export function AiBadge() {
  return (
    <Box component="span" sx={aiBadgeSx}>
      {translate("apiToken.aiBadge")}
    </Box>
  );
}

const aiBadgeSx = {
  border: 1,
  borderColor: "currentColor",
  borderRadius: `${designTokens.radius.sm}px`,
  display: "inline-block",
  fontSize: (theme: Theme) => theme.typography.pxToRem(10),
  fontWeight: 700,
  lineHeight: 1,
  ml: 0.5,
  px: 0.5,
  py: 0.25,
  verticalAlign: "1px",
} as const;
