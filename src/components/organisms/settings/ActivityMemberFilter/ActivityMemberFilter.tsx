"use client";

import ArrowDropDownRoundedIcon from "@mui/icons-material/ArrowDropDownRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { MemberAvatar } from "atoms/ui/MemberAvatar/MemberAvatar";
import { translate } from "i18n/translate";
import type { ActivityMember } from "internal/activityLog";

/** 叠在一起显示的头像最多几个。 */
const stackedAvatarLimit = 3;
const avatarSize = 26;

export type ActivityMemberFilterProps = {
  members: ActivityMember[];
  /** 选中的成员；null 为所有人。 */
  value: string | null;
  onChange: (userId: string | null) => void;
};

/** 操作记录标题右边的成员筛选：未选时叠放成员头像，选中后显示该成员头像与名字。 */
export function ActivityMemberFilter({
  members,
  onChange,
  value,
}: ActivityMemberFilterProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const selected = value
    ? (members.find((member) => member.userId === value) ?? null)
    : null;

  const choose = (userId: string | null) => {
    setAnchor(null);
    if (userId !== value) onChange(userId);
  };

  return (
    <>
      <ButtonBase
        aria-haspopup="menu"
        aria-label={
          selected ? selected.name : translate("activityLog.allMembers")
        }
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{
          alignItems: "center",
          border: 1,
          borderColor: selected ? "primary.main" : "divider",
          borderRadius: 999,
          bgcolor: selected ? "primary.main" : "transparent",
          color: selected ? "primary.contrastText" : "text.secondary",
          gap: 0.5,
          pl: 0.5,
          pr: 0.25,
          py: 0.25,
        }}
      >
        {selected ? (
          <>
            <MemberAvatar
              avatarUrl={selected.avatarUrl}
              color={selected.color}
              name={selected.name}
              seed={selected.userId}
              size={avatarSize}
            />
            <Typography
              noWrap
              sx={{ fontWeight: 700, maxWidth: 96 }}
              variant="body2"
            >
              {selected.name}
            </Typography>
          </>
        ) : (
          <Box sx={{ display: "flex" }}>
            {members.slice(0, stackedAvatarLimit).map((member, index) => (
              <Box
                key={member.userId}
                sx={{
                  borderRadius: "50%",
                  boxShadow: (theme) =>
                    index > 0
                      ? `0 0 0 2px ${theme.palette.background.default}`
                      : "none",
                  display: "flex",
                  ml: index > 0 ? -1 : 0,
                }}
              >
                <MemberAvatar
                  avatarUrl={member.avatarUrl}
                  color={member.color}
                  name={member.name}
                  seed={member.userId}
                  size={avatarSize}
                />
              </Box>
            ))}
          </Box>
        )}
        <ArrowDropDownRoundedIcon />
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        onClose={() => setAnchor(null)}
        open={anchor !== null}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
      >
        <MenuItem onClick={() => choose(null)} selected={value === null}>
          {translate("activityLog.allMembers")}
        </MenuItem>
        {members.map((member) => (
          <MenuItem
            key={member.userId}
            onClick={() => choose(member.userId)}
            selected={member.userId === value}
          >
            <ListItemIcon>
              <MemberAvatar
                avatarUrl={member.avatarUrl}
                color={member.color}
                name={member.name}
                seed={member.userId}
                size={24}
              />
            </ListItemIcon>
            {member.name}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
