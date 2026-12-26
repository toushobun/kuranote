"use client";

import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button, { type ButtonProps } from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Portal from "@mui/material/Portal";
import Snackbar from "@mui/material/Snackbar";
import type { SxProps, Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { useEffect, useId, useState, type ReactNode } from "react";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { actionPendingMessages } from "config/actionPendingMessages";
import { useUserTheme } from "theme/UserThemeProvider";
import { designTokens } from "theme/theme";
import { confirmDialogZIndex } from "theme/zIndex";
import type { UserThemeKey } from "theme/userThemeTokens";
import type { ActionState } from "types/actions";
import { preloadImage } from "utils/preloadImage";

const dialogText = {
  cancel: "取消",
  confirm: "确认",
  delete: "删除",
} as const;

const deleteIllustrationByTheme = {
  amberWarmth:
    "/assets/kura-delete-confirm/delete_illustration_amber_warmth.webp",
  deepSeaStarlight:
    "/assets/kura-delete-confirm/delete_illustration_deep_sea.webp",
  emeraldMorning:
    "/assets/kura-delete-confirm/delete_illustration_emerald_morning.webp",
  flameRed:
    "/assets/kura-delete-confirm/delete_illustration_crimson_flame.webp",
  lavenderDream:
    "/assets/kura-delete-confirm/delete_illustration_lavender_dream.webp",
  sakuraStory:
    "/assets/kura-delete-confirm/delete_illustration_sakura_story.webp",
} satisfies Record<UserThemeKey, string>;

/**
 * 提前下载当前主题的删除确认插画：弹窗打开时插画与文字同时出现，
 * 不用等打开后才去请求图片。
 */
export function usePreloadDeleteIllustration() {
  const { themeKey } = useUserTheme();
  const illustrationSrc = deleteIllustrationByTheme[themeKey];

  useEffect(() => {
    preloadImage(illustrationSrc);
  }, [illustrationSrc]);

  return illustrationSrc;
}

export type FeedbackDialogProps = {
  aboveModal?: boolean;
  bottomOffset?: string;
  description?: ReactNode;
  onClose: () => void;
  open: boolean;
  title: ReactNode;
};

type FeedbackTone = "error" | "pending" | "success";

function FeedbackDialog({
  aboveModal = false,
  bottomOffset,
  description,
  onClose,
  open,
  title,
  tone,
}: FeedbackDialogProps & { tone: FeedbackTone }) {
  const isError = tone === "error";
  const isPending = tone === "pending";
  const snackbar = (
    <Snackbar
      anchorOrigin={{ horizontal: "center", vertical: "bottom" }}
      // 处理中不自动消失，变成成功 / 失败后再开始计时。
      autoHideDuration={isPending ? null : 3000}
      onClose={onClose}
      open={open}
      sx={feedbackSnackbarSx(bottomOffset, aboveModal)}
    >
      <Alert
        closeText="关闭"
        icon={
          isError ? (
            <ErrorOutlineRoundedIcon sx={{ fontSize: 24 }} />
          ) : isPending ? (
            <CircularProgress color="inherit" size={22} thickness={5} />
          ) : (
            <CheckCircleOutlineRoundedIcon sx={{ fontSize: 24 }} />
          )
        }
        onClose={onClose}
        role={isError ? "alert" : "status"}
        severity={isError ? "error" : "success"}
        sx={feedbackAlertSx(isError)}
        variant="standard"
      >
        <AlertTitle sx={dialogTitleSx}>{title}</AlertTitle>
        {description ? (
          <Typography
            color="textSecondary"
            component="p"
            sx={dialogDescriptionSx}
          >
            {description}
          </Typography>
        ) : null}
      </Alert>
    </Snackbar>
  );

  return aboveModal ? <Portal>{snackbar}</Portal> : snackbar;
}

export function SuccessFeedbackDialog(props: FeedbackDialogProps) {
  return <FeedbackDialog {...props} tone="success" />;
}

/** 同一个提示从「处理中」变成成功 / 失败（如后台上传的保存，#1270）。 */
export function ProgressFeedbackDialog(
  props: FeedbackDialogProps & { tone: FeedbackTone },
) {
  return <FeedbackDialog {...props} />;
}

export function FailureFeedbackDialog({
  aboveModal = true,
  ...props
}: FeedbackDialogProps) {
  return <FeedbackDialog {...props} aboveModal={aboveModal} tone="error" />;
}

/** 一次操作的结果反馈，成功与失败同一时间只显示其中一个。 */
export type OperationFeedbackState =
  | { kind: "success"; title: string }
  | { kind: "failure"; message: string; title: string };

type OperationFeedbackProps = Pick<
  FeedbackDialogProps,
  "aboveModal" | "bottomOffset" | "onClose"
> & {
  feedback: OperationFeedbackState | null;
};

export function OperationFeedback({
  aboveModal,
  bottomOffset,
  feedback,
  onClose,
}: OperationFeedbackProps) {
  return (
    <>
      <SuccessFeedbackDialog
        aboveModal={aboveModal}
        bottomOffset={bottomOffset}
        onClose={onClose}
        open={feedback?.kind === "success"}
        title={feedback?.kind === "success" ? feedback.title : ""}
      />
      <FailureFeedbackDialog
        aboveModal={aboveModal}
        bottomOffset={bottomOffset}
        description={feedback?.kind === "failure" ? feedback.message : ""}
        onClose={onClose}
        open={feedback?.kind === "failure"}
        title={feedback?.kind === "failure" ? feedback.title : ""}
      />
    </>
  );
}

type ActionFailureFeedbackProps = Omit<
  FeedbackDialogProps,
  "description" | "onClose" | "open"
> & {
  state: Pick<ActionState, "error" | "errorKey">;
};

export function ActionFailureFeedback({
  state,
  ...dialogProps
}: ActionFailureFeedbackProps) {
  const currentErrorKey = state.errorKey ?? state.error ?? null;
  const [closedErrorKey, setClosedErrorKey] = useState<string | null>(null);
  const open = state.error !== undefined && currentErrorKey !== closedErrorKey;

  return (
    <FailureFeedbackDialog
      {...dialogProps}
      description={state.error ?? null}
      onClose={() => setClosedErrorKey(currentErrorKey)}
      open={open}
    />
  );
}

export type ConfirmationDialogProps = {
  cancelLabel?: ReactNode;
  confirmColor?: ButtonProps["color"];
  /** 确认按钮放在左边（默认在右边）。连续两次确认时第二次换位置，防止顺手连点。 */
  confirmFirst?: boolean;
  confirmLabel?: ReactNode;
  description?: ReactNode;
  /** 确认后的处理失败时留在弹窗内显示，可直接重试或取消。 */
  error?: ReactNode;
  illustration?: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
  open: boolean;
  /** 确认后等待服务器结果：弹窗不关闭、取消禁用、确认按钮显示处理中。 */
  pending?: boolean;
  pendingLabel?: string;
  title: ReactNode;
};

export function ConfirmationDialog({
  cancelLabel = dialogText.cancel,
  confirmColor = "primary",
  confirmFirst = false,
  confirmLabel = dialogText.confirm,
  description,
  error,
  illustration,
  onCancel,
  onConfirm,
  open,
  pending = false,
  pendingLabel = actionPendingMessages.confirm,
  title,
}: ConfirmationDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const cancelButton = (
    <Button disabled={pending} fullWidth onClick={onCancel} variant="outlined">
      {cancelLabel}
    </Button>
  );
  const confirmButton = (
    <ActionButton
      color={confirmColor}
      fullWidth
      onClick={onConfirm}
      pending={pending}
      pendingLabel={pendingLabel}
      variant="contained"
    >
      {confirmLabel}
    </ActionButton>
  );

  return (
    <Dialog
      aria-busy={pending || undefined}
      aria-describedby={description ? descriptionId : undefined}
      aria-labelledby={titleId}
      // 宽度跟着文字走（见 dialogPaperSx），不用 MUI 的固定档位。
      maxWidth={false}
      // 处理中点背景、按 Esc 都不关闭，结果出来前不能离开。
      onClose={pending ? undefined : onCancel}
      open={open}
      slotProps={{ paper: { sx: dialogPaperSx } }}
      sx={confirmationDialogSx}
    >
      <DialogContent sx={confirmationContentSx}>
        {illustration}
        <DialogTitle component="h2" id={titleId} sx={confirmationTitleSx}>
          {title}
        </DialogTitle>
        {description ? (
          <Typography
            color="textSecondary"
            component="div"
            id={descriptionId}
            sx={confirmationDescriptionSx}
          >
            {description}
          </Typography>
        ) : null}
        {error ? (
          <Alert role="alert" severity="error" sx={confirmationErrorSx}>
            {error}
          </Alert>
        ) : null}
      </DialogContent>
      <DialogActions sx={confirmationActionsSx}>
        {confirmFirst ? confirmButton : cancelButton}
        {confirmFirst ? cancelButton : confirmButton}
      </DialogActions>
    </Dialog>
  );
}

export type DeleteConfirmationDialogProps = Omit<
  ConfirmationDialogProps,
  "confirmColor" | "confirmLabel" | "illustration"
> & {
  confirmColor?: ButtonProps["color"];
  confirmLabel?: ReactNode;
  illustration?: ReactNode;
};

export function DeleteConfirmationDialog({
  confirmColor = "error",
  confirmLabel = dialogText.delete,
  illustration,
  pendingLabel = actionPendingMessages.remove,
  ...props
}: DeleteConfirmationDialogProps) {
  const illustrationSrc = usePreloadDeleteIllustration();

  return (
    <ConfirmationDialog
      {...props}
      confirmColor={confirmColor}
      confirmLabel={confirmLabel}
      pendingLabel={pendingLabel}
      illustration={
        illustration ?? (
          <Box
            alt=""
            aria-hidden="true"
            component="img"
            decoding="sync"
            src={illustrationSrc}
            sx={confirmationIllustrationSx}
          />
        )
      }
    />
  );
}

function feedbackSnackbarSx(
  bottomOffset?: string,
  aboveModal = false,
): SxProps<Theme> {
  return (theme) => ({
    ...(bottomOffset
      ? {
          // MUI Snackbar 在 sm 以上会重设 bottom，这里保持传入偏移。
          bottom: {
            xs: bottomOffset,
            sm: bottomOffset,
          },
        }
      : {}),
    zIndex: aboveModal ? theme.zIndex.snackbar : theme.zIndex.modal - 1,
  });
}

function feedbackAlertSx(isError: boolean) {
  return {
    alignItems: "center",
    bgcolor: "background.paper",
    border: "1.5px solid",
    borderColor: isError ? "error.main" : "divider",
    borderRadius: `${designTokens.radius.xl}px`,
    boxShadow: 6,
    color: "text.primary",
    maxWidth: 444,
    px: 2,
    py: 1.75,
    width: "100%",
    "& .MuiAlert-icon": {
      alignItems: "center",
      bgcolor: isError
        ? "var(--user-theme-feedback-error-bg)"
        : "var(--user-theme-feedback-success-bg)",
      borderRadius: "50%",
      color: isError
        ? "var(--user-theme-feedback-error-text)"
        : "var(--user-theme-feedback-success-text)",
      display: "flex",
      flexShrink: 0,
      height: 44,
      justifyContent: "center",
      mr: 1.5,
      p: 0,
      width: 44,
    },
    "& .MuiAlert-message": {
      flex: 1,
      minWidth: 0,
      p: 0,
    },
    "& .MuiAlert-action": {
      alignItems: "flex-start",
      color: "text.secondary",
      mt: 0,
      pl: 0.5,
      pt: 0,
    },
  };
}

// 确认框按内容收窄：短文案不再撑满屏幕，长文案在上限处折行。
const confirmationDialogWidth = { min: 280, max: 400 } as const;
const dialogScreenMargin = "24px";

const dialogPaperSx = {
  borderRadius: `${designTokens.radius.xl}px`,
  maxWidth: `min(${confirmationDialogWidth.max}px, calc(100% - ${dialogScreenMargin}))`,
  minWidth: `min(${confirmationDialogWidth.min}px, calc(100% - ${dialogScreenMargin}))`,
  mx: 1.5,
  width: "fit-content",
};

// 从底部抽屉里弹出的确认框也要显示在抽屉之上。
const confirmationDialogSx = { zIndex: confirmDialogZIndex };

const confirmationContentSx = {
  alignItems: "center",
  display: "flex",
  flexDirection: "column",
  px: 3,
  pb: 1,
  pt: 2.5,
  textAlign: "center",
};

const confirmationIllustrationSx = {
  height: { xs: 132, sm: 152 },
  objectFit: "contain",
  width: { xs: 132, sm: 152 },
};

const dialogTitleSx = {
  color: "text.primary",
  fontSize: 14,
  fontWeight: 700,
  mb: 0,
  mt: 0,
};

const dialogDescriptionSx = {
  fontSize: 13,
  lineHeight: 1.6,
  mt: 0.25,
};

const confirmationTitleSx = {
  color: "text.primary",
  fontSize: 20,
  fontWeight: 900,
  p: 0,
  textAlign: "center",
};

const confirmationDescriptionSx = {
  lineHeight: 1.8,
  mt: 1,
  textAlign: "center",
};

const confirmationErrorSx = {
  mt: 2,
  textAlign: "left",
  width: "100%",
};

const confirmationActionsSx = {
  gap: 1.25,
  px: 3,
  pb: 3,
  pt: 2,
};
