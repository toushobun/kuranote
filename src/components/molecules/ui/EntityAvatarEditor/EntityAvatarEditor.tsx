"use client";

import type { EntityAvatarImageActions } from "types/actions";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import {
  EntityAvatar,
  type EntityAvatarKind,
} from "atoms/ui/EntityAvatar/EntityAvatar";
import { translate } from "i18n/translate";

import { EntityAvatarPickerDrawer } from "./EntityAvatarPickerDrawer";
import type { WebsiteIconStatus } from "./useWebsiteIconFetch";

const statusColor = {
  error: "warning.main",
  loading: "text.secondary",
  success: "success.main",
} as const;

const avatarSize = 56;

/**
 * 商家 / 账户编辑页共用的头像预览区（#1149）：头像 + 获取状态 + 改用文字图标。
 * 传了 imageActions 时点头像打开「更换头像」抽屉（预设图标 / 图片 / 图片网址），选好后经 onSelect 换上。
 * 预览中的头像地址经隐藏字段 previewIconUrl 随表单提交。
 */
export function EntityAvatarEditor({
  error,
  iconUrl,
  imageActions,
  kind,
  name,
  onClear,
  onSelect,
  status,
  toneKey,
}: {
  error?: string;
  iconUrl: string;
  imageActions?: EntityAvatarImageActions;
  kind: EntityAvatarKind;
  name: string;
  onClear: () => void;
  onSelect?: (iconUrl: string) => void;
  status: WebsiteIconStatus;
  toneKey: string;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const canChange = Boolean(imageActions && onSelect);
  // 只在失败时补一行原因；已获取时只留状态和「改用文字图标」（用户 2026-12-17）。
  const helper =
    status === "error"
      ? (error ?? translate("entityAvatar.errorHelper"))
      : null;
  const avatar = (
    <EntityAvatar
      iconUrl={status === "loading" ? null : iconUrl}
      kind={kind}
      loading={status === "loading"}
      loadingLabel={translate("entityAvatar.loading")}
      name={name}
      size={avatarSize}
      toneKey={toneKey}
    />
  );

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
      <input name="previewIconUrl" readOnly type="hidden" value={iconUrl} />
      {canChange ? (
        <ButtonBase
          aria-label={translate("entityAvatar.change")}
          disabled={status === "loading"}
          onClick={() => setPickerOpen(true)}
          sx={{
            borderRadius: kind === "merchant" ? "50%" : "24%",
            flexShrink: 0,
            position: "relative",
          }}
        >
          {avatar}
          <Box
            aria-hidden
            sx={{
              alignItems: "center",
              bgcolor: "primary.main",
              border: "2px solid",
              borderColor: "background.paper",
              borderRadius: "50%",
              bottom: -4,
              color: "primary.contrastText",
              display: "flex",
              height: 24,
              justifyContent: "center",
              position: "absolute",
              right: -4,
              width: 24,
            }}
          >
            <EditRoundedIcon sx={{ fontSize: 14 }} />
          </Box>
        </ButtonBase>
      ) : (
        avatar
      )}
      <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
        {status === "idle" ? null : (
          <Stack
            direction="row"
            spacing={0.75}
            sx={{ alignItems: "center", color: statusColor[status] }}
          >
            {status === "success" ? (
              <CheckCircleRoundedIcon fontSize="small" />
            ) : status === "error" ? (
              <ErrorOutlineRoundedIcon fontSize="small" />
            ) : null}
            <Typography
              color="inherit"
              role="status"
              sx={{ fontWeight: 800 }}
              variant="body2"
            >
              {translate(`entityAvatar.${status}`)}
            </Typography>
          </Stack>
        )}
        {helper ? (
          <Typography color="textSecondary" variant="body2">
            {helper}
          </Typography>
        ) : null}
        {iconUrl && status !== "loading" ? (
          <Button
            onClick={onClear}
            size="small"
            sx={{
              alignSelf: "start",
              lineHeight: 1.5,
              minHeight: 0,
              minWidth: 0,
              p: 0,
            }}
            type="button"
          >
            {translate("entityAvatar.clear")}
          </Button>
        ) : null}
      </Stack>
      {imageActions && onSelect ? (
        <EntityAvatarPickerDrawer
          iconUrl={iconUrl}
          imageActions={imageActions}
          kind={kind}
          onClose={() => setPickerOpen(false)}
          onSelect={onSelect}
          open={pickerOpen}
        />
      ) : null}
    </Stack>
  );
}
