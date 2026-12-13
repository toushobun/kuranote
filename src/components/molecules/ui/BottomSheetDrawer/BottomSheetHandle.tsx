import Box from "@mui/material/Box";
import { designTokens } from "theme/theme";

/** 底部抽屉共用的拖动条。 */
export function BottomSheetHandle({ testId }: { testId?: string }) {
  return (
    <Box
      aria-hidden
      data-bottom-sheet-drag-header
      data-testid={testId}
      sx={{
        display: "flex",
        flexShrink: 0,
        justifyContent: "center",
        pt: 1.25,
      }}
    >
      <Box
        sx={{
          bgcolor: "divider",
          borderRadius: `${designTokens.radius.full}px`,
          height: 4,
          width: 48,
        }}
      />
    </Box>
  );
}
