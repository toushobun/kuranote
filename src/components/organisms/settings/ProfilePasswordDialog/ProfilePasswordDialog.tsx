"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useId, type FormEvent } from "react";
import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";

import { passwordMaxLength, getPasswordRuleText } from "lib/validators/auth";
import { OperationFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import type { ChangePasswordAction, PasswordChangeOtpAction } from "types/auth";

import { useProfilePasswordDialog } from "./useProfilePasswordDialog";

type ProfilePasswordDialogProps = {
  changePasswordAction: ChangePasswordAction;
  email: string | null;
  onClose: () => void;
  open: boolean;
  requestOtpAction: PasswordChangeOtpAction;
};

/**
 * 修改密码弹框。所有用户（包括尚未设置密码的 Google 用户）都通过登录邮箱验证码确认本人后设置新密码；
 * 弹框关闭后仍保持挂载，以便展示 Action 结果反馈。
 */
export function ProfilePasswordDialog({
  changePasswordAction,
  email,
  onClose,
  open,
  requestOtpAction,
}: ProfilePasswordDialogProps) {
  const titleId = useId();
  const dialog = useProfilePasswordDialog({
    changePasswordAction,
    onClose,
    open,
    requestOtpAction,
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dialog.canSave) dialog.save();
  }

  return (
    <>
      <KeyboardAwareDialog
        aria-labelledby={titleId}
        fullWidth
        maxWidth="xs"
        onClose={dialog.pending ? undefined : onClose}
        open={open}
      >
        <Box component="form" noValidate onSubmit={handleSubmit}>
          <DialogTitle id={titleId}>
            {translate("settings.profilePasswordDialog.title")}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2}>
              <Typography color="textSecondary" variant="body2">
                {translate("settings.profilePasswordDialog.description", {
                  email: email ?? "",
                  hasEmail: String(Boolean(email)),
                })}
              </Typography>
              <ActionButton
                pending={dialog.isSending}
                pendingLabel={translate("actionPending.send")}
                disabled={!dialog.canSendOtp && !dialog.isSending}
                onClick={dialog.sendOtp}
                type="button"
                variant="outlined"
              >
                {dialog.cooldownSeconds > 0
                  ? translate("settings.profilePasswordDialog.resendCooldown", {
                      seconds: String(dialog.cooldownSeconds),
                    })
                  : dialog.otpSent
                    ? translate("settings.profilePasswordDialog.resendOtp")
                    : translate("settings.profilePasswordDialog.sendOtp")}
              </ActionButton>
              {dialog.otpSent ? (
                <>
                  <Typography color="success" role="status" variant="body2">
                    {dialog.sentMessage}
                  </Typography>
                  <TextField
                    autoComplete="one-time-code"
                    fullWidth
                    label={translate(
                      "settings.profilePasswordDialog.tokenLabel",
                    )}
                    name="token"
                    onChange={(event) => dialog.setToken(event.target.value)}
                    slotProps={{
                      htmlInput: { inputMode: "numeric", maxLength: 6 },
                    }}
                    value={dialog.token}
                  />
                  <TextField
                    autoComplete="new-password"
                    fullWidth
                    helperText={getPasswordRuleText()}
                    label={translate(
                      "settings.profilePasswordDialog.passwordLabel",
                    )}
                    name="password"
                    onChange={(event) => dialog.setPassword(event.target.value)}
                    slotProps={{ htmlInput: { maxLength: passwordMaxLength } }}
                    type="password"
                    value={dialog.password}
                  />
                  <TextField
                    autoComplete="new-password"
                    fullWidth
                    label={translate(
                      "settings.profilePasswordDialog.passwordConfirmLabel",
                    )}
                    name="passwordConfirm"
                    onChange={(event) =>
                      dialog.setPasswordConfirm(event.target.value)
                    }
                    slotProps={{ htmlInput: { maxLength: passwordMaxLength } }}
                    type="password"
                    value={dialog.passwordConfirm}
                  />
                </>
              ) : null}
            </Stack>
          </DialogContent>
          <DialogActions sx={actionsSx}>
            <Button
              disabled={dialog.pending}
              onClick={onClose}
              type="button"
              variant="outlined"
            >
              {translate("settings.profilePasswordDialog.cancel")}
            </Button>
            <ActionButton
              pending={dialog.isSaving}
              pendingLabel={translate("actionPending.save")}
              disabled={!dialog.canSave && !dialog.isSaving}
              type="submit"
              variant="contained"
            >
              {translate("settings.profilePasswordDialog.save")}
            </ActionButton>
          </DialogActions>
        </Box>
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

const actionsSx = {
  px: 3,
  pb: 2.5,
};
