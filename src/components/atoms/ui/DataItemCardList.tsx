import Stack, { type StackProps } from "@mui/material/Stack";

import { designTokens } from "theme/theme";

/**
 * 一张张数据卡片（账户、分类、商家、账本等）排成的竖向列表。
 * 卡片间距统一取 `designTokens.spacing.listItemGap`，新列表直接用它即可保持一致。
 */
export function DataItemCardList({ sx, ...props }: StackProps) {
  return (
    <Stack
      sx={[
        { gap: designTokens.spacing.listItemGap },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...props}
    />
  );
}
