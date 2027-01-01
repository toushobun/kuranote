"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useId, type FormEvent } from "react";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import {
  apiTokenLifetimes,
  apiTokenNameMaxLength,
  type ApiTokenLifetime,
} from "internal/apiToken";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import { OperationFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { SegmentTabs } from "molecules/ui/SegmentTabs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";

import {
  useApiTokenCreateDialog,
  type CreateApiTokenAction,
} from "./useApiTokenCreateDialog";

type ApiTokenCreateDialogProps = {
  action: CreateApiTokenAction;
  defaultLedgerId: string;
  ledgers: readonly { id: string; name: string }[];
  onClose: () => void;
  open: boolean;
};

const permissionItems = [
  {
    get label() {
      return translate("apiToken.canWrite");
    },
    value: "write",
  },
  {
    get label() {
      return translate("apiToken.readOnly");
    },
    value: "read",
  },
] as const;

export function ApiTokenCreateDialog({
  action,
  defaultLedgerId,
  ledgers,
  onClose,
  open,
}: ApiTokenCreateDialogProps) {
  const titleId = useId();
  const dialog = useApiTokenCreateDialog({ action, defaultLedgerId, onClose });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog.canSubmit) dialog.submit();
  }

  return (
    <>
      <KeyboardAwareDialog
        aria-labelledby={titleId}
        fullWidth
        maxWidth="xs"
        onClose={dialog.close}
        open={open}
      >
        {dialog.created ? (
          <>
            <DialogTitle id={titleId}>
              {translate("apiToken.createdTitle")}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={1.5}>
                <Box sx={tokenBoxSx}>{dialog.created.token}</Box>
                <Typography sx={{ color: "text.secondary" }} variant="body2">
                  {translate("apiToken.createdNote")}
                </Typography>
              </Stack>
            </DialogContent>
            <DialogActions sx={actionsSx}>
              <Button onClick={dialog.copy} type="button" variant="outlined">
                {dialog.copied
                  ? translate("apiToken.copied")
                  : translate("apiToken.copy")}
              </Button>
              <Button onClick={dialog.close} type="button" variant="contained">
                {translate("apiToken.done")}
              </Button>
            </DialogActions>
          </>
        ) : (
          <Box component="form" noValidate onSubmit={handleSubmit}>
            <DialogTitle id={titleId}>
              {translate("apiToken.createTitle")}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ pt: 1 }}>
                <TextField
                  autoComplete="off"
                  fullWidth
                  label={translate("apiToken.name")}
                  onChange={(event) => dialog.setName(event.target.value)}
                  slotProps={{
                    htmlInput: { maxLength: apiTokenNameMaxLength },
                  }}
                  value={dialog.name}
                />
                {ledgers.length > 1 ? (
                  <TextField
                    fullWidth
                    label={translate("apiToken.ledger")}
                    onChange={(event) => dialog.setLedgerId(event.target.value)}
                    select
                    value={dialog.ledgerId}
                  >
                    {ledgers.map((ledger) => (
                      <MenuItem key={ledger.id} value={ledger.id}>
                        {ledger.name}
                      </MenuItem>
                    ))}
                  </TextField>
                ) : null}
                <SegmentTabs
                  ariaLabel={translate("apiToken.permission")}
                  fullWidth
                  items={permissionItems}
                  onChange={(value) => dialog.setCanWrite(value === "write")}
                  value={dialog.canWrite ? "write" : "read"}
                />
                <TextField
                  fullWidth
                  label={translate("apiToken.lifetime")}
                  onChange={(event) =>
                    dialog.setLifetime(event.target.value as ApiTokenLifetime)
                  }
                  select
                  value={dialog.lifetime}
                >
                  {apiTokenLifetimes.map((lifetime) => (
                    <MenuItem key={lifetime} value={lifetime}>
                      {translate(`apiToken.lifetimes.${lifetime}`)}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            </DialogContent>
            <DialogActions sx={actionsSx}>
              <Button
                disabled={dialog.pending}
                onClick={dialog.close}
                type="button"
                variant="outlined"
              >
                {translate("apiToken.cancel")}
              </Button>
              <ActionButton
                disabled={!dialog.canSubmit && !dialog.pending}
                pending={dialog.pending}
                pendingLabel={translate("actionPending.generate")}
                type="submit"
                variant="contained"
              >
                {translate("apiToken.create")}
              </ActionButton>
            </DialogActions>
          </Box>
        )}
      </KeyboardAwareDialog>
      <OperationFeedback
        aboveModal
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        feedback={dialog.feedback}
        onClose={dialog.closeFeedback}
      />
    </>
  );
}

const actionsSx = { pb: 2.5, px: 3 };

const tokenBoxSx = {
  bgcolor: "action.hover",
  borderRadius: 1.5,
  fontFamily: "monospace",
  fontSize: 14,
  p: 1.5,
  userSelect: "all",
  wordBreak: "break-all",
} as const;
