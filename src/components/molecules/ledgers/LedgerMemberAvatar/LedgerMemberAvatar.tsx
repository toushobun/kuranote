import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import Box from "@mui/material/Box";

import { themeColorTokens, type ThemeColorKey } from "theme/themeColorTokens";

type LedgerMemberAvatarProps =
  | {
      avatarUrl: string | null;
      displayColor: ThemeColorKey;
      variant?: "member";
    }
  | { variant: "placeholder" };

/** 成员列表行里的小头像：成员用个性色描边（有头像图时显示图），待邀请成员用虚线圈。 */
export function LedgerMemberAvatar(props: LedgerMemberAvatarProps) {
  if (props.variant === "placeholder") {
    return (
      <Box sx={[avatarSx, placeholderSx]}>
        <PersonOutlineRoundedIcon fontSize="small" />
      </Box>
    );
  }

  const colorToken = themeColorTokens[props.displayColor];

  return (
    <Box
      sx={[
        avatarSx,
        {
          bgcolor: colorToken.accentSoft,
          borderColor: colorToken.accent,
          color: colorToken.accent,
        },
      ]}
    >
      {props.avatarUrl ? (
        <Box alt="" component="img" src={props.avatarUrl} sx={imageSx} />
      ) : (
        <PersonRoundedIcon fontSize="small" />
      )}
    </Box>
  );
}

const avatarSx = {
  alignItems: "center",
  border: "1px solid",
  borderRadius: "50%",
  boxSizing: "border-box",
  display: "inline-flex",
  height: "100%",
  justifyContent: "center",
  overflow: "hidden",
  width: "100%",
} as const;

const placeholderSx = {
  bgcolor: "background.paper",
  borderColor: "text.disabled",
  borderStyle: "dashed",
  color: "text.secondary",
} as const;

const imageSx = {
  display: "block",
  height: "100%",
  objectFit: "cover",
  width: "100%",
} as const;
