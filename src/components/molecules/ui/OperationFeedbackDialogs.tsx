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
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import { translatedMessages } from "i18n/translatedMessages";
import { useUserTheme } from "theme/UserThemeProvider";
import { designTokens } from "theme/theme";
import { confirmDialogZIndex } from "theme/zIndex";
import type { UserThemeKey } from "theme/userThemeTokens";
import type { ActionState } from "types/actions";
import { preloadImage } from "utils/preloadImage";

import { feedbackStack } from "./feedbackStack";

const dialogText = translatedMessages({
  cancel: "sharedUi.OperationFeedbackDialogs.cancel",
  confirm: "sharedUi.OperationFeedbackDialogs.confirm",
  delete: "sharedUi.OperationFeedbackDialogs.delete",
});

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

type FeedbackDialogInternalProps = FeedbackDialogProps & {
  /** 收起动画结束后（useFeedbackToasts 在这时才移除这一条）。 */
  onExited?: () => void;
  tone: FeedbackTone;
};

/**
 * 打开期间登记到共用叠放，返回往上让出的距离。收起后保持最后的位置淡出，
 * 不跟着跳回底部。
 */
function useFeedbackStackOffset(
  open: boolean,
  onClose: () => void,
  element: HTMLElement | null,
) {
  const [id, setId] = useState<number | null>(null);
  const onCloseRef = useRef(onClose);
  const [lastOffset, setLastOffset] = useState(0);

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useLayoutEffect(() => {
    if (!open) return;
    const registeredId = feedbackStack.register(() => onCloseRef.current());
    setId(registeredId);
    return () => feedbackStack.unregister(registeredId);
  }, [open]);

  useLayoutEffect(() => {
    if (id === null || !element) return;
    const measure = () => feedbackStack.setHeight(id, element.offsetHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, id]);

  const offset = useSyncExternalStore(
    feedbackStack.subscribe,
    () => (id === null ? null : feedbackStack.offsetOf(id)),
    () => null,
  );
  if (offset !== null && offset !== lastOffset) setLastOffset(offset);
  return offset ?? lastOffset;
}

function FeedbackDialog({
  aboveModal = false,
  bottomOffset,
  description,
  onClose,
  onExited,
  open,
  title,
  tone,
}: FeedbackDialogInternalProps) {
  const isError = tone === "error";
  const isPending = tone === "pending";
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const stackOffset = useFeedbackStackOffset(open, onClose, element);
  const snackbar = (
    <Snackbar
      anchorOrigin={{ horizontal: "center", vertical: "bottom" }}
      // 处理中不自动消失，变成成功 / 失败后再开始计时。
      autoHideDuration={isPending ? null : 3000}
      // 点页面别处不收起：连续操作时旧提示要留着，被新的往上挤。
      onClose={(_, reason) => {
        if (reason !== "clickaway") onClose();
      }}
      open={open}
      ref={setElement}
      slotProps={onExited ? { transition: { onExited } } : undefined}
      sx={feedbackSnackbarSx(bottomOffset, aboveModal, stackOffset)}
    >
      <Alert
        closeText={translate("sharedUi.OperationFeedbackDialogs.close")}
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
  props: FeedbackDialogProps & {
    /** 收起动画结束后（列表里有多条时在这时移除）。 */
    onExited?: () => void;
    tone: FeedbackTone;
  },
) {
  return <FeedbackDialog {...props} />;
}

export function FailureFeedbackDialog({
  aboveModal = true,
  ...props
}: FeedbackDialogProps) {
  return <FeedbackDialog {...props} aboveModal={aboveModal} tone="error" />;
}

type FeedbackToastInput = {
  description?: ReactNode;
  /** 这一条收起时（自动消失、点关闭、被新的挤出叠放）。 */
  onClose?: () => void;
  title: ReactNode;
};

type FeedbackToast = FeedbackToastInput & {
  id: number;
  open: boolean;
  tone: "error" | "success";
};

/**
 * 每调用一次就弹出一条新的提示条，已经显示着的往上挤（#1490）。
 * 连续操作（连续保存、连续改设置等）用这个，不要用一个 open 状态反复打开。
 */
export function useFeedbackToasts({
  aboveModal,
  bottomOffset,
}: Pick<FeedbackDialogProps, "aboveModal" | "bottomOffset"> = {}) {
  const [toasts, setToasts] = useState<readonly FeedbackToast[]>([]);
  const nextIdRef = useRef(0);

  const show = useCallback(
    (tone: FeedbackToast["tone"], toast: FeedbackToastInput) => {
      nextIdRef.current += 1;
      const id = nextIdRef.current;
      setToasts((current) => [...current, { ...toast, id, open: true, tone }]);
    },
    [],
  );
  const showSuccess = useCallback(
    (toast: FeedbackToastInput) => show("success", toast),
    [show],
  );
  const showFailure = useCallback(
    (toast: FeedbackToastInput) => show("error", toast),
    [show],
  );

  function close(toast: FeedbackToast) {
    if (!toast.open) return;
    setToasts((current) =>
      current.map((item) =>
        item.id === toast.id ? { ...item, open: false } : item,
      ),
    );
    toast.onClose?.();
  }

  function remove(id: number) {
    setToasts((current) => current.filter((item) => item.id !== id));
  }

  const element = toasts.map((toast) => (
    <FeedbackDialog
      aboveModal={toast.tone === "error" ? (aboveModal ?? true) : aboveModal}
      bottomOffset={bottomOffset}
      description={toast.description}
      key={toast.id}
      onClose={() => close(toast)}
      onExited={() => remove(toast.id)}
      open={toast.open}
      title={toast.title}
      tone={toast.tone}
    />
  ));

  return { element, showFailure, showSuccess };
}

/** 一次操作的结果反馈：每次换成新的结果对象就弹出一条新的提示条。 */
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
  const { element, showFailure, showSuccess } = useFeedbackToasts({
    aboveModal,
    bottomOffset,
  });
  const latestFeedbackRef = useRef(feedback);
  const shownFeedbackRef = useRef<OperationFeedbackState | null>(null);
  const onCloseRef = useRef(onClose);

  useLayoutEffect(() => {
    latestFeedbackRef.current = feedback;
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!feedback || shownFeedbackRef.current === feedback) return;
    shownFeedbackRef.current = feedback;
    // 只有最新的一条收起时才通知调用方清掉结果，较早的一条到时消失不影响新的。
    const closeIfLatest = () => {
      if (latestFeedbackRef.current === feedback) onCloseRef.current();
    };
    if (feedback.kind === "success") {
      showSuccess({ onClose: closeIfLatest, title: feedback.title });
    } else {
      showFailure({
        description: feedback.message,
        onClose: closeIfLatest,
        title: feedback.title,
      });
    }
  }, [feedback, showFailure, showSuccess]);

  return <>{element}</>;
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
  pendingLabel = translate("actionPending.confirm"),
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
  pendingLabel = translate("actionPending.remove"),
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
  bottomOffset: string | undefined,
  aboveModal: boolean,
  stackOffset: number,
): SxProps<Theme> {
  return (theme) => ({
    // 被新的提示条挤上去。用 translate 而不是 transform：MUI 在 sm 以上用 transform 水平居中。
    translate: `0 ${-stackOffset}px`,
    transition: theme.transitions.create("translate", {
      duration: theme.transitions.duration.short,
      easing: theme.transitions.easing.easeOut,
    }),
    "@media (prefers-reduced-motion: reduce)": { transition: "none" },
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
