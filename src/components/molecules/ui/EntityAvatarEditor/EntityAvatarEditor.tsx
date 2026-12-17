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
import { entityAvatarMessages as m } from "config/entityAvatarMessages";

import type { WebsiteIconStatus } from "./useWebsiteIconFetch";

const statusColor = {
  error: "warning.main",
  idle: "text.secondary",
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
  const helper =
    status === "success"
      ? m.successHelper
      : status === "error"
        ? (error ?? m.errorHelper)
        : null;

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
      <input name="previewIconUrl" readOnly type="hidden" value={iconUrl} />
      <EntityAvatar
        iconUrl={status === "loading" ? null : iconUrl}
        kind={kind}
        loading={status === "loading"}
        loadingLabel={m.loading}
        name={name}
        size={72}
        toneKey={toneKey}
      />
      <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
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
            {m[status]}
          </Typography>
        </Stack>
        {helper ? (
          <Typography color="textSecondary" variant="body2">
            {helper}
          </Typography>
        ) : null}
        {iconUrl && status !== "loading" ? (
          <Button
            onClick={onClear}
            size="small"
            sx={{ alignSelf: "start", p: 0 }}
            type="button"
          >
            {m.clear}
          </Button>
        ) : null}
      </Stack>
    </Stack>
  );
}
