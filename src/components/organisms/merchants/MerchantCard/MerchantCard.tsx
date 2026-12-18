"use client";

import EditRoundedIcon from "@mui/icons-material/EditRounded";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import { alpha, type Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";

import { DataItemCard } from "atoms/ui/DataItemCard";
import {
  NavigationFeedbackLink,
  navigationFeedbackCardSx,
} from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { SortableDragHandle } from "molecules/ui/SortableList/SortableDragHandle/SortableDragHandle";
import type { SortableHandleProps } from "molecules/ui/SortableList/SortableItem";
import { designTokens } from "theme/theme";
import {
  getStableFallbackThemeColorKey,
  themeColorTokens,
  type ThemeColorKey,
} from "theme/themeColorTokens";
import type { ServerAction } from "types/actions";
import type { Merchant, MerchantTag } from "types/merchants";

import { MerchantNameOptions } from "../MerchantNameOptions/MerchantNameOptions";

import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { KuraItemIcon } from "atoms/icons";

type MerchantCardProps = {
  canManageMerchants?: boolean;
  handleProps?: SortableHandleProps;
  editHref: string;
  ledgerId: string;
  merchant: Merchant;
  pending?: boolean;
  setPreferredAliasAction?: ServerAction;
};

const merchantCardActionButtonSx = {
  "@media (hover: hover)": {
    "&:hover": { bgcolor: "action.hover" },
  },
  border: "1px solid",
  borderColor: "divider",
  borderRadius: `${designTokens.radius.md}px`,
  flexShrink: 0,
  height: 40,
  width: 40,
} as const;

function createChipPattern(patternColor: string) {
  const pattern = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"><path fill="${patternColor}" d="M6 0L12 6L6 12L0 6Z"/></svg>`;

  return `url("data:image/svg+xml,${encodeURIComponent(pattern)}")`;
}

const merchantTagColorByName: Readonly<Record<string, ThemeColorKey>> = {
  生鲜: "lime",
  超市: "lime",
  母婴: "sakura",
  图书文具: "lavender",
  家居: "amber",
  日用: "sky",
  便利店: "sky",
  餐饮: "amber",
  百货店: "sakura",
  电商: "lavender",
  旅行: "aqua",
  通讯: "indigo",
  生活: "jade",
};

function getMerchantTagChipSx(tag: MerchantTag) {
  const colorKey =
    merchantTagColorByName[tag.name] ?? getStableFallbackThemeColorKey(tag.id);
  const color = themeColorTokens[colorKey];

  return {
    "& .MuiChip-icon": {
      color: "inherit",
      fontSize: 16,
      lineHeight: 1,
      ml: 1.25,
      mr: 0.5,
    },
    "& .MuiChip-label": { pl: 0.5, pr: 1.25 },
    bgcolor: color.chipBackground,
    backgroundImage: createChipPattern(alpha(color.chipText, 0.02)),
    borderColor: color.chipBorder,
    borderRadius: `${designTokens.radius.sm}px`,
    color: color.chipText,
    fontSize: (theme: Theme) => theme.typography.body2.fontSize,
    fontWeight: 600,
    height: 28,
  } as const;
}

export function MerchantCard({
  canManageMerchants = true,
  editHref,
  handleProps,
  merchant,
  pending,
  setPreferredAliasAction,
}: MerchantCardProps) {
  return (
    <DataItemCard sx={navigationFeedbackCardSx}>
      <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
        <EntityAvatar
          kind="merchant"
          name={merchant.name}
          size={44}
          iconUrl={merchant.icon_url}
          toneKey={merchant.id}
        />

        {/* 排版与账户卡片一致：头像垂直居中，名称下方紧跟名称标签（#1149）。 */}
        <Stack spacing={0.65} sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ fontSize: { xs: 16, sm: 17 }, fontWeight: 800 }}
          >
            {merchant.name}
          </Typography>
          {merchant.note ? (
            <Typography color="textSecondary" variant="body2">
              {merchant.note}
            </Typography>
          ) : null}
          <MerchantNameOptions
            merchant={merchant}
            pending={pending}
            setPreferredAliasAction={
              canManageMerchants ? setPreferredAliasAction : undefined
            }
          />
        </Stack>

        {canManageMerchants ? (
          <>
            <NavigationFeedbackLink
              aria-label={`编辑${merchant.name}`}
              href={editHref}
              sx={[merchantCardActionButtonSx, { color: "action.active" }]}
            >
              <EditRoundedIcon fontSize="small" />
            </NavigationFeedbackLink>
            {handleProps ? (
              <SortableDragHandle
                name={merchant.name}
                handleProps={handleProps}
                sx={merchantCardActionButtonSx}
              />
            ) : null}
          </>
        ) : null}
      </Stack>
      {merchant.tags.length > 0 ? (
        <>
          <Divider sx={{ borderStyle: "dashed", my: 1 }} />
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1.5, pl: 2 }}>
            {merchant.tags.map((tag) => (
              <Chip
                icon={
                  <Box aria-hidden component="span">
                    <KuraItemIcon fallback="tag-default" name={tag.icon} />
                  </Box>
                }
                key={tag.id}
                label={tag.name}
                size="small"
                sx={getMerchantTagChipSx(tag)}
                variant="outlined"
              />
            ))}
          </Stack>
        </>
      ) : null}
    </DataItemCard>
  );
}
