"use client";

import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import {
  EntityAvatar,
  type EntityAvatarKind,
} from "atoms/ui/EntityAvatar/EntityAvatar";
import { translate } from "i18n/translate";

import type { WebsiteIconStatus } from "./useWebsiteIconFetch";

const statusColor = {
  error: "warning.main",
  loading: "text.secondary",
  success: "success.main",
} as const;

/**
 * 商家 / 账户编辑页共用的头像预览区（#1149）：头像 + 获取状态 + 改用文字图标。
 * 预览中的图标地址经隐藏字段 previewIconUrl 随表单提交。
 */
export function EntityAvatarEditor({
  error,
  iconUrl,
  kind,
  name,
  onClear,
  status,
  toneKey,
}: {
  error?: string;
  iconUrl: string;
  kind: EntityAvatarKind;
  name: string;
  onClear: () => void;
  status: WebsiteIconStatus;
  toneKey: string;
}) {
  // 只在失败时补一行原因；已获取时只留状态和「改用文字图标」（用户 2026-12-17）。
  const helper =
    status === "error"
      ? (error ?? translate("entityAvatar.errorHelper"))
      : null;

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
      <input name="previewIconUrl" readOnly type="hidden" value={iconUrl} />
      <EntityAvatar
        iconUrl={status === "loading" ? null : iconUrl}
        kind={kind}
        loading={status === "loading"}
        loadingLabel={translate("entityAvatar.loading")}
        name={name}
        size={56}
        toneKey={toneKey}
      />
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
    </Stack>
  );
}
