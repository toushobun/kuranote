"use client";

import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useId } from "react";
import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";

import type { UserLedgerDisplayName } from "internal/user";
import { designTokens } from "theme/theme";

type LedgerNicknameSyncDialogProps = {
  displayName: string;
  ledgers: readonly UserLedgerDisplayName[];
  onClose: () => void;
  onConfirm: () => void;
  onOnlyPersonal: () => void;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onToggle: (ledgerId: string) => void;
  open: boolean;
  pending: boolean;
  selectedLedgerIds: ReadonlySet<string>;
};

/** 修改昵称时询问是否同步修改各账本内的昵称；勾选状态由调用方管理。 */
export function LedgerNicknameSyncDialog({
  displayName,
  ledgers,
  onClose,
  onConfirm,
  onOnlyPersonal,
  onSelectAll,
  onSelectNone,
  onToggle,
  open,
  pending,
  selectedLedgerIds,
}: LedgerNicknameSyncDialogProps) {
  const titleId = useId();

  return (
    <Dialog
      aria-labelledby={titleId}
      fullWidth
      maxWidth="xs"
      onClose={pending ? undefined : onClose}
      open={open}
    >
      <DialogTitle id={titleId}>
        {translate("settings.ledgerNicknameSyncDialog.title")}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={1.25}>
          <Typography color="textSecondary" variant="body2">
            {translate("settings.ledgerNicknameSyncDialog.description", {
              displayName,
            })}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              disabled={pending}
              onClick={onSelectAll}
              size="small"
              type="button"
            >
              {translate("settings.ledgerNicknameSyncDialog.selectAll")}
            </Button>
            <Button
              disabled={pending}
              onClick={onSelectNone}
              size="small"
              type="button"
            >
              {translate("settings.ledgerNicknameSyncDialog.selectNone")}
            </Button>
          </Stack>
          <List
            aria-label={translate(
              "settings.ledgerNicknameSyncDialog.listLabel",
            )}
            disablePadding
            sx={listSx}
          >
            {ledgers.map((ledger) => {
              const labelId = `${titleId}-${ledger.ledgerId}`;

              return (
                <ListItem disablePadding key={ledger.ledgerId}>
                  <ListItemButton
                    disabled={pending}
                    onClick={() => onToggle(ledger.ledgerId)}
                    sx={listItemButtonSx}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <Checkbox
                        checked={selectedLedgerIds.has(ledger.ledgerId)}
                        disableRipple
                        edge="start"
                        slotProps={{
                          input: { "aria-labelledby": labelId },
                        }}
                        tabIndex={-1}
                      />
                    </ListItemIcon>
                    <ListItemText
                      id={labelId}
                      primary={ledger.ledgerName}
                      secondary={translate(
                        "settings.ledgerNicknameSyncDialog.currentNickname",
                        { displayName: ledger.displayName },
                      )}
                      slotProps={{
                        primary: { noWrap: true },
                        secondary: { noWrap: true },
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        </Stack>
      </DialogContent>
      <DialogActions sx={actionsSx}>
        <Button
          disabled={pending}
          onClick={onOnlyPersonal}
          type="button"
          variant="outlined"
        >
          {translate("settings.ledgerNicknameSyncDialog.onlyPersonal")}
        </Button>
        <ActionButton
          pending={pending}
          pendingLabel={translate("actionPending.confirm")}
          onClick={onConfirm}
          type="button"
          variant="contained"
        >
          {translate("settings.ledgerNicknameSyncDialog.confirm")}
        </ActionButton>
      </DialogActions>
    </Dialog>
  );
}

const listSx = {
  border: 1,
  borderColor: "divider",
  borderRadius: `${designTokens.radius.item}px`,
  maxHeight: 320,
  overflowY: "auto",
};

const listItemButtonSx = {
  py: 0.5,
};

const actionsSx = {
  px: 3,
  pb: 2.5,
};
