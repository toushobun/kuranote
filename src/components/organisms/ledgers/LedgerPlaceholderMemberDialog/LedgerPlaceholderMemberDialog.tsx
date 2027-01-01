"use client";

import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import LinkRoundedIcon from "@mui/icons-material/LinkRounded";
import Button from "@mui/material/Button";
import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { translate } from "i18n/translate";
import Chip from "@mui/material/Chip";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { LedgerPlaceholderNameField } from "molecules/ledgers/LedgerPlaceholderNameField";
import {
  DeleteConfirmationDialog,
  OperationFeedback,
} from "molecules/ui/OperationFeedbackDialogs";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import {
  ledgerInviteRoleLabels,
  type LedgerPlaceholderMemberActions,
  type PendingLedgerInvite,
} from "types/ledgers";
import {
  formatInviteCreatedAt,
  type LedgerPlaceholderMemberRowView,
} from "utils/ledgerMembers";

import { useLedgerPlaceholderMemberDialog } from "./useLedgerPlaceholderMemberDialog";

type LedgerPlaceholderMemberDialogProps = {
  /** 为 null 时只读：不提供改名、删除和邀请入口。 */
  actions: LedgerPlaceholderMemberActions | null;
  ledgerId: string;
  onClose: () => void;
  onCreateInvite: (placeholderId: string) => void;
  onOpenInvite: (invite: PendingLedgerInvite) => void;
  open: boolean;
  /** 当前查看的待邀请成员行；删除成功后为 null。 */
  row: LedgerPlaceholderMemberRowView | null;
};

/**
 * 待邀请成员的详情弹框。只提供占位需要的改名、专属链接（查看 / 生成）与删除入口，
 * 不提供改角色、记账人、颜色等真实成员功能。新增待邀请成员统一走「邀请成员」
 * 入口（#809）。弹框关闭后仍保持挂载，以便展示 Action 结果反馈。
 */
export function LedgerPlaceholderMemberDialog({
  actions,
  ledgerId,
  onClose,
  onCreateInvite,
  onOpenInvite,
  open,
  row,
}: LedgerPlaceholderMemberDialogProps) {
  const {
    closeFeedback,
    deleteConfirmDialogProps,
    deleting,
    feedback,
    renameAction,
    renaming,
    requestDelete,
  } = useLedgerPlaceholderMemberDialog({ actions, ledgerId, onClose });
  const canManage = actions !== null;
  const invite = row?.invite ?? null;
  const isOpen = open && row !== null;

  return (
    <>
      <KeyboardAwareDialog
        fullWidth
        maxWidth="xs"
        onClose={onClose}
        open={isOpen}
      >
        <DialogTitle sx={dialogTitleSx}>
          {translate("placeholderMember.detailDialogTitle")}
          <IconButton
            aria-label={translate("placeholderMember.close")}
            onClick={onClose}
            sx={dialogCloseSx}
            type="button"
          >
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {row ? (
            <Stack spacing={2} sx={{ pt: 0.5 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Typography noWrap sx={nameSx}>
                  {row.placeholder.displayName}
                </Typography>
                <Chip
                  label={
                    !canManage
                      ? translate("placeholderMember.pendingLabel")
                      : invite
                        ? translate("placeholderMember.statusLinkPending")
                        : translate("placeholderMember.statusNoLink")
                  }
                  size="small"
                />
              </Stack>

              {canManage ? (
                <Stack
                  action={renameAction}
                  component="form"
                  key={row.placeholder.id}
                  spacing={1.25}
                  useFlexGap
                >
                  <input name="ledgerId" type="hidden" value={ledgerId} />
                  <input
                    name="placeholderId"
                    type="hidden"
                    value={row.placeholder.id}
                  />
                  <LedgerPlaceholderNameField
                    defaultValue={row.placeholder.displayName}
                    label={translate("placeholderMember.renameLabel")}
                  />
                  <SubmitButton
                    label={translate("placeholderMember.renameSave")}
                    pending={renaming}
                  />
                </Stack>
              ) : (
                <Typography color="textSecondary" variant="body2">
                  {translate("placeholderMember.readOnlyNote")}
                </Typography>
              )}

              <NotMemberNote />

              {canManage ? (
                <>
                  <Divider />
                  <Stack spacing={1.25}>
                    <Typography sx={sectionTitleSx}>
                      {translate("placeholderMember.inviteSectionTitle")}
                    </Typography>
                    {invite ? (
                      <>
                        <Typography color="textSecondary" variant="body2">
                          {`${translate("placeholderMember.statusLinkPending")} · ${ledgerInviteRoleLabels[invite.role]} · ${formatInviteCreatedAt(invite.createdAt)}`}
                        </Typography>
                        <Button
                          fullWidth
                          onClick={() => onOpenInvite(invite)}
                          startIcon={<LinkRoundedIcon />}
                          type="button"
                          variant="outlined"
                        >
                          {translate("placeholderMember.viewInvite")}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Typography color="textSecondary" variant="body2">
                          {translate(
                            "placeholderMember.inviteDialogDescription",
                          )}
                        </Typography>
                        <Button
                          fullWidth
                          onClick={() => onCreateInvite(row.placeholder.id)}
                          startIcon={<LinkRoundedIcon />}
                          type="button"
                          variant="contained"
                        >
                          {translate("placeholderMember.generateInvite")}
                        </Button>
                      </>
                    )}
                  </Stack>
                  <Divider />
                  <ActionButton
                    color="error"
                    pending={deleting}
                    pendingLabel={translate("actionPending.remove")}
                    fullWidth
                    onClick={() => requestDelete(row.placeholder)}
                    startIcon={<DeleteOutlineRoundedIcon />}
                    type="button"
                    variant="outlined"
                  >
                    {translate("placeholderMember.deleteAction")}
                  </ActionButton>
                </>
              ) : null}
            </Stack>
          ) : null}
        </DialogContent>
      </KeyboardAwareDialog>

      <DeleteConfirmationDialog {...deleteConfirmDialogProps} />
      <OperationFeedback
        aboveModal
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        feedback={feedback}
        onClose={closeFeedback}
      />
    </>
  );
}

function SubmitButton({ label, pending }: { label: string; pending: boolean }) {
  return (
    <ActionButton
      fullWidth
      pending={pending}
      pendingLabel={translate("actionPending.save")}
      type="submit"
      variant="contained"
    >
      {label}
    </ActionButton>
  );
}

function NotMemberNote() {
  return (
    <Stack direction="row" spacing={0.75} sx={noteSx}>
      <InfoOutlinedIcon fontSize="small" />
      <Typography color="textSecondary" variant="body2">
        {translate("placeholderMember.notMemberNote")}
      </Typography>
    </Stack>
  );
}

const dialogTitleSx = {
  pr: 6,
};

const dialogCloseSx = {
  color: "text.secondary",
  position: "absolute",
  right: 12,
  top: 10,
};

const nameSx = {
  fontSize: 20,
  fontWeight: 900,
  minWidth: 0,
};

const sectionTitleSx = {
  fontWeight: 800,
};

const noteSx = {
  alignItems: "flex-start",
  color: "var(--user-theme-action-text)",
};
