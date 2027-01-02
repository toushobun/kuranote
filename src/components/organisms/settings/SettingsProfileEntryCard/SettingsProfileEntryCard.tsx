"use client";

import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";

import { NavigationFeedbackLink } from "atoms/ui/NavigationFeedbackLink/NavigationFeedbackLink";
import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { SectionCard } from "molecules/ui/SectionCard";
import { getDisplayNameInitial } from "organisms/settings/ProfileAvatarUploader/ProfileAvatarUploader";
import { createProfileAvatarSx } from "organisms/settings/ProfileAvatarUploader/profileAvatarSx";
import { settingsEntryCardSx } from "organisms/settings/SettingsEntryList/settingsEntryCardSx";
import { actionHoverInteractionSx } from "theme/actionHoverSx";
import { typographyStyles } from "theme/typographyTokens";

type SettingsProfileEntryCardProps = {
  /** 不传 = 加载画面：头像和昵称还没读到。 */
  profile?: {
    avatarUrl: string | null;
    displayName: string;
  };
};

/** 「我的」顶部的个人卡片：头像 + 昵称，点进个人主页。 */
export function SettingsProfileEntryCard({
  profile,
}: SettingsProfileEntryCardProps) {
  return (
    <SectionCard component="section" sx={settingsEntryCardSx}>
      <NavigationFeedbackLink
        href={routePaths.settingsProfile}
        sx={[rowSx, actionHoverInteractionSx]}
      >
        {profile ? (
          <Avatar alt="" src={profile.avatarUrl ?? undefined} sx={avatarSx}>
            {getDisplayNameInitial(profile.displayName)}
          </Avatar>
        ) : (
          <Skeleton
            height={avatarSize}
            sx={{ flexShrink: 0 }}
            variant="circular"
            width={avatarSize}
          />
        )}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="span" noWrap sx={nameSx}>
            {profile ? profile.displayName : <Skeleton width="40%" />}
          </Typography>
          <Typography component="span" sx={captionSx}>
            {translate("settings.profilePage.title")}
          </Typography>
        </Box>
        <ChevronRightRoundedIcon sx={chevronSx} />
      </NavigationFeedbackLink>
    </SectionCard>
  );
}

const avatarSize = 56;

const avatarSx = createProfileAvatarSx(avatarSize);

const rowSx = {
  alignItems: "center",
  color: "text.primary",
  display: "flex",
  gap: 1.75,
  px: 2,
  py: 2,
  textDecoration: "none",
  width: "100%",
} as const;

const nameSx = {
  ...typographyStyles.cardTitle,
  color: "var(--user-theme-balance-text)",
  display: "block",
  fontSize: 18,
};

const captionSx = {
  color: "text.secondary",
  display: "block",
  fontSize: 13,
  mt: 0.25,
};

const chevronSx = {
  color: "text.secondary",
  flexShrink: 0,
  fontSize: 22,
};
