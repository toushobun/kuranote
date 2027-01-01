"use client";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import Button from "@mui/material/Button";
import { KeyboardAwareDialog } from "molecules/ui/KeyboardAwareDialog/KeyboardAwareDialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useActionState, useRef, useState } from "react";

import { translate } from "i18n/translate";
import { LedgerInviteIdentityNotice } from "molecules/ledgers/LedgerInviteIdentityNotice";
import { LedgerInviteLinkField } from "molecules/ledgers/LedgerInviteLinkField";
import { LedgerInviteQrCode } from "molecules/ledgers/LedgerInviteQrCode";
import { LedgerInviteRoleRow } from "molecules/ledgers/LedgerInviteRoleRow";
import { LedgerPlaceholderNameField } from "molecules/ledgers/LedgerPlaceholderNameField";
import {
  ConfirmationDialog,
  FailureFeedbackDialog,
  SuccessFeedbackDialog,
} from "molecules/ui/OperationFeedbackDialogs";
import { useActionConfirmDialog } from "molecules/ui/useActionConfirmDialog/useActionConfirmDialog";
import { usePendingLedgerInvites } from "organisms/ledgers/LedgerInvitePendingContext/LedgerInvitePendingContext";
import { LedgerPlaceholderMemberDialog } from "organisms/ledgers/LedgerPlaceholderMemberDialog/LedgerPlaceholderMemberDialog";
import { LedgerPlaceholderMemberRow } from "organisms/ledgers/LedgerPlaceholderMemberRow/LedgerPlaceholderMemberRow";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { SettingsEntryButton } from "organisms/settings/SettingsEntryList/SettingsEntryList";
import type {
  LedgerInviteActionState,
  LedgerInviteStateAction,
  LedgerPlaceholderMemberActions,
  LedgerPlaceholderMemberSummary,
} from "types/ledgers";
import {
  buildLedgerPlaceholderRows,
  formatInviteCreatedAt,
} from "utils/ledgerMembers";

import { useLedgerInviteEntry } from "./useLedgerInviteEntry";

type LedgerInviteEntryProps = {
  action: LedgerInviteStateAction;
  canInvite: boolean;
  ledgerId: string;
  ledgerName?: string;
  /** 仅管理者传入；为 null 时占位只读，不显示任何管理入口。 */
  placeholderMemberActions?: LedgerPlaceholderMemberActions | null;
  placeholderMembers?: LedgerPlaceholderMemberSummary[];
  token?: string | null;
};

const initialLedgerInviteActionState: LedgerInviteActionState = {};

export function LedgerInviteEntry({
  action,
  canInvite,
  ledgerId,
  ledgerName = translate("ledgerUi.LedgerInviteEntry.currentLedger"),
  placeholderMemberActions = null,
  placeholderMembers = [],
  token: initialToken = null,
}: LedgerInviteEntryProps) {
  const pendingInvites = usePendingLedgerInvites();
  // 成员区块只有「成员」与「待邀请成员」两类，邀请一律挂在对应待邀请成员行上。
  const placeholderRows = buildLedgerPlaceholderRows({
    pendingInvites,
    placeholders: placeholderMembers,
  });
  const canManagePlaceholders = canInvite && placeholderMemberActions !== null;
  const [selectedPlaceholderId, setSelectedPlaceholderId] = useState<
    string | null
  >(null);
  const [placeholderDialogOpen, setPlaceholderDialogOpen] = useState(false);
  const selectedPlaceholderRow =
    placeholderRows.find(
      (row) => row.placeholder.id === selectedPlaceholderId,
    ) ?? null;
  const [actionState, formAction, actionPending] = useActionState(
    action,
    initialLedgerInviteActionState,
  );
  const revokeFormRef = useRef<HTMLFormElement>(null);
  const revokeConfirmation = useActionConfirmDialog({
    pending: actionPending,
    state: actionState,
    submit: () => revokeFormRef.current?.requestSubmit(),
  });
  const {
    closeCopyFailedFeedback,
    closeCopyFeedback,
    closeCreatedFeedback,
    closeDraft,
    closeInviteDetails,
    closeManagementError,
    closeRevokedFeedback,
    copied,
    copyFailed,
    copyLink,
    created,
    draftLink,
    draftName,
    draftOpen,
    draftPlaceholderId,
    draftRole,
    draftToken,
    managementError,
    openNewDraft,
    revoked,
    selectedInvite,
    selectedLink,
    selectedToken,
    selectInvite,
    setDraftName,
    setDraftRole,
  } = useLedgerInviteEntry({
    actionState,
    initialToken,
  });

  // 身份说明中的名字始终取实时占位列表，不使用 fragment 或邀请中的快照。
  const draftPlaceholder = findPlaceholder(
    placeholderMembers,
    draftPlaceholderId,
  );
  const selectedInvitePlaceholder = findPlaceholder(
    placeholderMembers,
    selectedInvite?.placeholderId ?? null,
  );

  function openPlaceholderDialog(placeholderId: string) {
    setSelectedPlaceholderId(placeholderId);
    setPlaceholderDialogOpen(true);
  }

  return (
    <>
      {placeholderRows.map((row, index) => (
        <LedgerPlaceholderMemberRow
          canManage={canManagePlaceholders}
          isLast={!canInvite && index === placeholderRows.length - 1}
          key={row.placeholder.id}
          onClick={() => openPlaceholderDialog(row.placeholder.id)}
          row={row}
        />
      ))}

      {canInvite ? (
        <SettingsEntryButton
          icon={AddRoundedIcon}
          isLast
          label={translate("placeholderMember.inviteEntryTitle")}
          onClick={() => openNewDraft()}
          tone="action"
        />
      ) : null}

      <LedgerPlaceholderMemberDialog
        actions={canManagePlaceholders ? placeholderMemberActions : null}
        ledgerId={ledgerId}
        onClose={() => setPlaceholderDialogOpen(false)}
        onCreateInvite={(placeholderId) => {
          setPlaceholderDialogOpen(false);
          openNewDraft(placeholderId);
        }}
        onOpenInvite={(invite) => {
          setPlaceholderDialogOpen(false);
          selectInvite(invite);
        }}
        open={placeholderDialogOpen}
        row={selectedPlaceholderRow}
      />

      <KeyboardAwareDialog
        fullWidth
        maxWidth="xs"
        onClose={closeDraft}
        open={draftOpen}
      >
        <form action={formAction}>
          <DialogTitle sx={dialogTitleSx}>
            {draftPlaceholder
              ? translate("placeholderMember.draftTitle", {
                  name: draftPlaceholder.displayName,
                })
              : translate("placeholderMember.inviteDialogTitle")}
            <IconButton
              aria-label={translate("ledgerUi.LedgerInviteEntry.close")}
              onClick={closeDraft}
              sx={dialogCloseSx}
              type="button"
            >
              <CloseRoundedIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 0.5 }}>
              {draftToken ? null : (
                <Typography color="textSecondary" variant="body2">
                  {translate("placeholderMember.inviteDialogDescription")}
                </Typography>
              )}

              {/* 「邀请成员」必须填写名字；为已有待邀请成员生成链接时带上其 ID。 */}
              {draftToken ? null : draftPlaceholderId ? (
                <>
                  <input name="intent" type="hidden" value="create" />
                  <input
                    name="placeholderId"
                    type="hidden"
                    value={draftPlaceholderId}
                  />
                </>
              ) : (
                <>
                  <input name="intent" type="hidden" value="invite" />
                  <LedgerPlaceholderNameField
                    autoFocus
                    onChange={(event) => setDraftName(event.target.value)}
                    value={draftName}
                  />
                </>
              )}
              <LedgerInviteRoleRow
                onChange={draftToken ? undefined : setDraftRole}
                role={draftRole}
              />
              <input name="ledgerId" type="hidden" value={ledgerId} />
              <input name="role" type="hidden" value={draftRole} />

              <LedgerInviteLinkField link={draftLink} onCopy={copyLink} />
              {draftToken && draftPlaceholder ? (
                <LedgerInviteIdentityNotice
                  name={draftPlaceholder.displayName}
                  viewer="inviter"
                />
              ) : null}
              <LedgerInviteQrCode ledgerName={ledgerName} link={draftLink} />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            {draftToken ? (
              <Button
                fullWidth
                onClick={() => copyLink(draftLink)}
                startIcon={<ContentCopyRoundedIcon />}
                type="button"
                variant="contained"
              >
                {translate("ledgerUi.LedgerInviteEntry.copyLink")}
              </Button>
            ) : (
              <Button fullWidth type="submit" variant="contained">
                {translate("placeholderMember.inviteSubmit")}
              </Button>
            )}
          </DialogActions>
        </form>
      </KeyboardAwareDialog>

      <KeyboardAwareDialog
        fullWidth
        maxWidth="xs"
        onClose={closeInviteDetails}
        open={selectedInvite !== null && !revokeConfirmation.open}
      >
        <DialogTitle sx={dialogTitleSx}>
          {translate("ledgerUi.LedgerInviteEntry.detailTitle")}
          <IconButton
            aria-label={translate("ledgerUi.LedgerInviteEntry.closeDetail")}
            onClick={closeInviteDetails}
            sx={dialogCloseSx}
            type="button"
          >
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {selectedInvite ? (
            <Stack spacing={2} sx={{ pt: 0.5 }}>
              <LedgerInviteRoleRow role={selectedInvite.role} />
              <Stack spacing={0.5}>
                <DetailLine
                  label={translate("ledgerUi.LedgerInviteEntry.createdAt")}
                  value={formatInviteCreatedAt(selectedInvite.createdAt)}
                />
                <DetailLine
                  label={translate("ledgerUi.LedgerInviteEntry.status")}
                  value={translate("ledgerUi.LedgerInviteEntry.pending")}
                />
              </Stack>
              {selectedToken ? (
                <>
                  <LedgerInviteLinkField
                    link={selectedLink}
                    onCopy={copyLink}
                  />
                  {selectedInvitePlaceholder ? (
                    <LedgerInviteIdentityNotice
                      name={selectedInvitePlaceholder.displayName}
                      viewer="inviter"
                    />
                  ) : null}
                  <LedgerInviteQrCode
                    ledgerName={ledgerName}
                    link={selectedLink}
                  />
                </>
              ) : (
                <>
                  <Typography color="textSecondary" variant="body2">
                    {canInvite
                      ? translate("ledgerUi.LedgerInviteEntry.linkUnavailable")
                      : translate("ledgerUi.LedgerInviteEntry.adminOnly")}
                  </Typography>
                  <LedgerInviteQrCode
                    emptyMessage={translate(
                      "ledgerUi.LedgerInviteEntry.qrUnavailable",
                    )}
                    ledgerName={ledgerName}
                    link=""
                  />
                </>
              )}
            </Stack>
          ) : null}
        </DialogContent>
        {selectedToken || canInvite ? (
          <DialogActions sx={detailActionsSx}>
            {selectedToken ? (
              <Button
                fullWidth
                onClick={() => copyLink(selectedLink)}
                startIcon={<ContentCopyRoundedIcon />}
                type="button"
                variant="contained"
              >
                {translate("ledgerUi.LedgerInviteEntry.copyLink")}
              </Button>
            ) : null}
            {canInvite ? (
              <Button
                color="error"
                fullWidth
                onClick={revokeConfirmation.show}
                type="button"
                variant="outlined"
              >
                {translate("ledgerUi.LedgerInviteEntry.revoke")}
              </Button>
            ) : null}
          </DialogActions>
        ) : null}
      </KeyboardAwareDialog>

      <form action={formAction} ref={revokeFormRef}>
        <input name="intent" type="hidden" value="revoke" />
        <input name="ledgerId" type="hidden" value={ledgerId} />
        <input name="inviteId" type="hidden" value={selectedInvite?.id ?? ""} />
      </form>
      <ConfirmationDialog
        {...revokeConfirmation.dialogProps}
        confirmColor="error"
        confirmLabel={translate("placeholderMember.revokeConfirmLabel")}
        description={translate("placeholderMember.revokeConfirmDescription")}
        pendingLabel={translate("actionPending.revoke")}
        title={translate("placeholderMember.revokeConfirmTitle")}
      />

      <SuccessFeedbackDialog
        aboveModal
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        onClose={closeCopyFeedback}
        open={copied}
        title={translate("ledgerUi.LedgerInviteEntry.copied")}
      />
      <SuccessFeedbackDialog
        aboveModal
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        onClose={closeCreatedFeedback}
        open={created}
        title={translate("ledgerUi.LedgerInviteEntry.created")}
      />
      <SuccessFeedbackDialog
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        description={translate("ledgerUi.LedgerInviteEntry.expired")}
        onClose={closeRevokedFeedback}
        open={revoked}
        title={translate("ledgerUi.LedgerInviteEntry.revoked")}
      />
      <FailureFeedbackDialog
        aboveModal
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        onClose={closeCopyFailedFeedback}
        open={copyFailed}
        title={translate("ledgerUi.LedgerInviteEntry.copyFailed")}
      />
      <FailureFeedbackDialog
        aboveModal
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        description={managementError?.message}
        onClose={closeManagementError}
        open={managementError !== null}
        title={
          managementError
            ? translate(
                `placeholderMember.inviteFailureTitles.${managementError.operation}`,
              )
            : ""
        }
      />
    </>
  );
}

function DetailLine({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" sx={{ justifyContent: "space-between" }}>
      <Typography color="textSecondary" variant="body2">
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 700 }} variant="body2">
        {value}
      </Typography>
    </Stack>
  );
}

function findPlaceholder(
  placeholders: LedgerPlaceholderMemberSummary[],
  placeholderId: string | null,
) {
  return placeholderId
    ? (placeholders.find((placeholder) => placeholder.id === placeholderId) ??
        null)
    : null;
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

const detailActionsSx = {
  alignItems: "stretch",
  flexDirection: "column",
  gap: 1,
  px: 3,
  pb: 2.5,
  "& > :not(style) ~ :not(style)": { ml: 0 },
};
