import Box from "@mui/material/Box";

import {
  getStableFallbackThemeColorKey,
  themeColorTokens,
  type ThemeColorKey,
} from "theme/themeColorTokens";

/** 账本成员头像：有头像图显示图片，否则显示名字首字与成员颜色。 */
export function MemberAvatar({
  avatarUrl,
  color,
  name,
  seed,
  size = 36,
}: {
  avatarUrl?: string | null;
  color: ThemeColorKey | null;
  name: string;
  /** 未设置颜色时用来稳定地挑一个颜色（通常是用户 ID）。 */
  seed: string;
  size?: number;
}) {
  const token = themeColorTokens[color ?? getStableFallbackThemeColorKey(seed)];
  return (
    <Box
      aria-hidden
      sx={{
        alignItems: "center",
        bgcolor: token.accentSoft,
        border: "1px solid",
        borderColor: token.accent,
        borderRadius: "50%",
        color: token.accent,
        display: "inline-flex",
        flexShrink: 0,
        fontSize: size * 0.42,
        fontWeight: 700,
        height: size,
        justifyContent: "center",
        overflow: "hidden",
        width: size,
      }}
    >
      {avatarUrl ? (
        <Box
          alt=""
          component="img"
          src={avatarUrl}
          sx={{
            display: "block",
            height: "100%",
            objectFit: "cover",
            width: "100%",
          }}
        />
      ) : (
        (Array.from(name.trim())[0] ?? "")
      )}
    </Box>
  );
}
