"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import TextField from "@mui/material/TextField";
import { useActionState } from "react";

import type { LoginActionState } from "types/auth";

type LoginFormProps = {
  action: (
    prevState: LoginActionState,
    formData: FormData,
  ) => Promise<LoginActionState>;
  defaultEmail?: string;
};

const initialState: LoginActionState = {};
const shrinkInputLabelSlotProps = {
  inputLabel: {
    shrink: true,
  },
} as const;

export function LoginForm({ action, defaultEmail = "" }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <Box
      component="form"
      action={formAction}
      sx={{
        display: "grid",
        gap: 2,
      }}
    >
      {state.error ? <Alert severity="error">{state.error}</Alert> : null}

      <TextField
        label={translate("authUi.LoginForm.email")}
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={defaultEmail}
        required
        fullWidth
        slotProps={shrinkInputLabelSlotProps}
      />

      <TextField
        label={translate("authUi.LoginForm.password")}
        name="password"
        type="password"
        autoComplete="current-password"
        required
        fullWidth
        slotProps={shrinkInputLabelSlotProps}
      />

      <ActionButton
        type="submit"
        variant="contained"
        size="large"
        pending={isPending}
        pendingLabel={translate("actionPending.login")}
        fullWidth
      >
        {translate("authUi.LoginForm.submit")}
      </ActionButton>
    </Box>
  );
}
