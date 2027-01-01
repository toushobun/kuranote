"use client";

import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import ArrowDropDownRoundedIcon from "@mui/icons-material/ArrowDropDownRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useId, useState, type ReactNode } from "react";

import { ledgerInviteRoleLabels, type LedgerInviteRole } from "types/ledgers";
import { translate } from "i18n/translate";

const roleContent: Record<
  LedgerInviteRole,
  { icon: ReactNode; label: string }
> = {
  admin: {
    icon: <AdminPanelSettingsRoundedIcon />,
    get label() {
      return ledgerInviteRoleLabels.admin;
    },
  },
  member: {
    icon: <PersonRoundedIcon />,
    get label() {
      return ledgerInviteRoleLabels.member;
    },
  },
  viewer: {
    icon: <VisibilityRoundedIcon />,
    get label() {
      return ledgerInviteRoleLabels.viewer;
    },
  },
};

export function LedgerInviteRoleRow({
  onChange,
  role,
}: {
  onChange?: (role: LedgerInviteRole) => void;
  role: LedgerInviteRole;
}) {
  const { icon, label } = roleContent[role];
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const menuId = useId();
  const menuOpen = anchorEl !== null;

  return (
    <Stack direction="row" spacing={1.4} sx={{ alignItems: "center" }}>
      <Box sx={iconBoxSx}>{icon}</Box>
      <Stack spacing={0.3} sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="span" sx={labelSx}>
          {translate("ledgerUi.LedgerInviteRoleRow.title")}
        </Typography>
        {onChange ? (
          <>
            <Button
              aria-controls={menuOpen ? menuId : undefined}
              aria-expanded={menuOpen ? "true" : undefined}
              aria-haspopup="menu"
              aria-label={translate("ledgerUi.LedgerInviteRoleRow.selectRole", {
                label,
              })}
              endIcon={<ArrowDropDownRoundedIcon />}
              onClick={(event) => setAnchorEl(event.currentTarget)}
              size="small"
              sx={roleButtonSx}
              type="button"
            >
              {label}
            </Button>
            <Menu
              anchorEl={anchorEl}
              id={menuId}
              onClose={() => setAnchorEl(null)}
              open={menuOpen}
            >
              {(Object.keys(roleContent) as LedgerInviteRole[]).map((value) => (
                <MenuItem
                  key={value}
                  onClick={() => {
                    onChange(value);
                    setAnchorEl(null);
                  }}
                  selected={value === role}
                >
                  {roleContent[value].label}
                </MenuItem>
              ))}
            </Menu>
          </>
        ) : (
          <Typography component="span" sx={valueSx}>
            {label}
          </Typography>
        )}
      </Stack>
    </Stack>
  );
}

const iconBoxSx = {
  alignItems: "center",
  bgcolor: "var(--user-theme-icon-badge-bg)",
  borderRadius: "50%",
  color: "var(--user-theme-icon-badge-color)",
  display: "inline-flex",
  flexShrink: 0,
  height: 44,
  justifyContent: "center",
  width: 44,
  "& .MuiSvgIcon-root": {
    fontSize: 24,
  },
} as const;

const labelSx = {
  color: "text.secondary",
  fontSize: 13,
  fontWeight: 700,
};

const valueSx = {
  fontSize: 15,
  fontWeight: 800,
};

const roleButtonSx = {
  alignSelf: "flex-start",
  color: "text.primary",
  fontSize: 15,
  fontWeight: 800,
  justifyContent: "flex-start",
  minWidth: 0,
  mx: -1,
  my: -0.5,
  textTransform: "none",
};
