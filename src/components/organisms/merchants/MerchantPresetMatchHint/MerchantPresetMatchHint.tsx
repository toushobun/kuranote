"use client";

import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { EntityAvatar } from "atoms/ui/EntityAvatar/EntityAvatar";
import { translate } from "i18n/translate";
import type { MerchantPresetMatch } from "internal/merchant";
import { designTokens } from "theme/theme";

/**
 * 新增商家时名称对上预设商家的提醒卡片（#1505）。
 * 「直接添加」是表单的提交按钮（带 presetKey），沿用新增商家的处理中、返回与选中逻辑。
 */
export function MerchantPresetMatchHint({
  adding = false,
  match,
  onDismiss,
  onFill,
  pending = false,
}: {
  /** 「直接添加」提交中：只在这个按钮上转圈。 */
  adding?: boolean;
  match: MerchantPresetMatch;
  onDismiss: () => void;
  onFill: () => void;
  /** 表单提交中（任一按钮），其他按钮一律不可点。 */
  pending?: boolean;
}) {
  const secondary = [...match.aliases, ...match.tagNames].join(" · ");
  return (
    <Box
      role="group"
      aria-label={translate("merchantPreset.nameMatch.title", {
        name: match.name,
      })}
      sx={{
        bgcolor: "var(--user-theme-icon-badge-bg)",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: `${designTokens.radius.item}px`,
        p: 1.5,
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <EntityAvatar
          iconUrl={match.iconUrl}
          kind="merchant"
          name={match.name}
          size={40}
          toneKey={`preset:${match.key}`}
        />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 700 }} variant="body2">
            {translate("merchantPreset.nameMatch.title", { name: match.name })}
          </Typography>
          {secondary ? (
            <Typography
              component="div"
              noWrap
              sx={{ color: "text.secondary", fontWeight: 400 }}
              variant="caption"
            >
              {secondary}
            </Typography>
          ) : null}
        </Box>
        <IconButton
          aria-label={translate("merchantPreset.nameMatch.dismiss")}
          disabled={pending}
          onClick={onDismiss}
          size="small"
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ mt: 1.25 }}>
        <Button
          disabled={pending}
          fullWidth
          onClick={onFill}
          size="small"
          variant="outlined"
        >
          {translate("merchantPreset.nameMatch.fill")}
        </Button>
        <ActionButton
          disabled={pending && !adding}
          fullWidth
          name="presetKey"
          pending={adding}
          pendingLabel={translate("actionPending.create")}
          size="small"
          type="submit"
          value={match.key}
          variant="contained"
        >
          {translate("merchantPreset.nameMatch.add")}
        </ActionButton>
      </Stack>
    </Box>
  );
}
