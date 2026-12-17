"use client";

import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { alpha } from "@mui/material/styles";
import { useState } from "react";

import { avatarToneFor } from "theme/avatarTones";
import { entityAvatarText } from "utils/entityAvatarText";

export type EntityAvatarKind = "account" | "merchant";

type ResponsiveSize = number | { sm: number; xs: number };

type EntityAvatarProps = {
  /** 商家为圆形，账户为圆角方形，一眼区分两类头像。 */
  kind: EntityAvatarKind;
  /** 没有图片（或图片加载失败）时显示名称文字。 */
  name: string;
  /** 配色按此固定，同一商家 / 账户颜色不变。 */
  toneKey: string;
  iconUrl?: string | null;
  loading?: boolean;
  loadingLabel?: string;
  size: ResponsiveSize;
};

/**
 * 商家 / 账户共用头像（#1149）：
 * - 有图片：图片铺满整个头像（白底 + 细边框，透明图标也能看清）；
 * - 没有图片或加载失败：名称文字 + 按 toneKey 固定的配色。
 */
export function EntityAvatar({
  iconUrl,
  kind,
  loading = false,
  loadingLabel,
  name,
  size,
  toneKey,
}: EntityAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const showIcon = Boolean(iconUrl) && iconUrl !== failedUrl;
  const tone = avatarToneFor(toneKey);
  const text = entityAvatarText(name);
  const textScale = Array.from(text).length > 1 ? 0.34 : 0.44;

  return (
    <Box
      aria-hidden={loading ? undefined : true}
      className="EntityAvatar-root"
      sx={{
        alignItems: "center",
        bgcolor: showIcon ? "common.white" : tone.backgroundColor,
        border: "1px solid",
        borderColor: showIcon ? "divider" : tone.borderColor,
        borderRadius: kind === "merchant" ? "50%" : "24%",
        boxSizing: "border-box",
        color: tone.color,
        display: "inline-flex",
        flexShrink: 0,
        fontSize: scaleSize(size, textScale),
        fontWeight: 800,
        height: size,
        justifyContent: "center",
        letterSpacing: 0,
        lineHeight: 1,
        overflow: "hidden",
        position: "relative",
        whiteSpace: "nowrap",
        width: size,
      }}
    >
      {showIcon && iconUrl ? (
        <Box
          key={iconUrl}
          alt=""
          className="EntityAvatar-image"
          component="img"
          onError={() => setFailedUrl(iconUrl)}
          src={iconUrl}
          sx={{ height: "100%", objectFit: "cover", width: "100%" }}
        />
      ) : (
        text
      )}
      {loading ? (
        <Box
          sx={{
            alignItems: "center",
            bgcolor: (theme) => alpha(theme.palette.background.paper, 0.72),
            display: "flex",
            inset: 0,
            justifyContent: "center",
            position: "absolute",
          }}
        >
          <CircularProgress aria-label={loadingLabel} size="40%" />
        </Box>
      ) : null}
    </Box>
  );
}

function scaleSize(size: ResponsiveSize, scale: number) {
  return typeof size === "number"
    ? size * scale
    : { sm: size.sm * scale, xs: size.xs * scale };
}
