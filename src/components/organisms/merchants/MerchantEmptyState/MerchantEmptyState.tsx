"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { merchantEmptyText } from "config/merchantText";
import { designTokens } from "theme/theme";
import { publicAssetUrl } from "utils/publicAssetUrl";

type MerchantEmptyStateProps =
  | {
      canManageMerchants: boolean;
      kind: "none";
      onCreate?: () => void;
    }
  | { keyword: string; kind: "search" };

/** 商家管理页的空状态：还没有商家，或搜索没有结果。 */
export function MerchantEmptyState(props: MerchantEmptyStateProps) {
  const isSearch = props.kind === "search";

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
      <Box
        alt={isSearch ? merchantEmptyText.searchAlt : merchantEmptyText.noneAlt}
        component="img"
        src={publicAssetUrl(
          isSearch
            ? "/assets/kura-search/search_illustration_amber_warmth.png"
            : "/assets/kura-merchant-empty/merchant_empty_amber_warmth.png",
        )}
        sx={{
          height: "auto",
          maxWidth: "100%",
          mb: 1,
          width: { xs: 320, sm: 360 },
        }}
      />
      <Typography component="h2" variant="h5" sx={{ fontWeight: 900 }}>
        {isSearch ? merchantEmptyText.searchTitle : merchantEmptyText.noneTitle}
      </Typography>
      <Typography color="textSecondary">
        {isSearch
          ? merchantEmptyText.searchDescription(props.keyword)
          : props.canManageMerchants
            ? merchantEmptyText.noneDescription
            : merchantEmptyText.noneReadonlyDescription}
      </Typography>
      {!isSearch && props.canManageMerchants ? (
        <Button
          onClick={props.onCreate}
          size="large"
          sx={{
            borderRadius: `${designTokens.radius.full}px`,
            minHeight: 48,
            minWidth: { xs: 240, sm: 280 },
            mt: 1,
          }}
          variant="contained"
        >
          {merchantEmptyText.createFirst}
        </Button>
      ) : null}
    </Stack>
  );
}
