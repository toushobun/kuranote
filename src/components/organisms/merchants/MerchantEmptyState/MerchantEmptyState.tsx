"use client";

import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { translate } from "i18n/translate";
import { ThemedIllustration } from "molecules/ui/ThemedIllustration/ThemedIllustration";
import { designTokens } from "theme/theme";

type MerchantEmptyStateProps = {
  canManageMerchants: boolean;
  onCreate?: () => void;
};

/** 商家管理页的空状态：还没有商家。 */
export function MerchantEmptyState({
  canManageMerchants,
  onCreate,
}: MerchantEmptyStateProps) {
  return (
    <Stack
      spacing={1.5}
      sx={{
        alignItems: "center",
        px: 2,
        py: { xs: 6, sm: 8 },
        textAlign: "center",
      }}
    >
      <ThemedIllustration
        alt={translate("merchant.empty.noneAlt")}
        assetPath="/assets/kura-merchant-empty/merchant_empty"
        sx={{
          height: "auto",
          maxWidth: "100%",
          mb: 1,
          width: { xs: 320, sm: 360 },
        }}
      />
      <Typography component="h2" variant="h5" sx={{ fontWeight: 900 }}>
        {translate("merchant.empty.noneTitle")}
      </Typography>
      {canManageMerchants ? (
        <Button
          onClick={onCreate}
          size="large"
          sx={{
            borderRadius: `${designTokens.radius.full}px`,
            minHeight: 48,
            minWidth: { xs: 240, sm: 280 },
            mt: 1,
          }}
          variant="contained"
        >
          {translate("merchant.empty.createFirst")}
        </Button>
      ) : (
        <Typography color="textSecondary">
          {translate("merchant.empty.noneReadonlyDescription")}
        </Typography>
      )}
    </Stack>
  );
}
