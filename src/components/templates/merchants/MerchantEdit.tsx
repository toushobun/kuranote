"use client";

import type { EntityAvatarImageActions } from "types/actions";
import {
  BackLayerScope,
  transactionBackLayerLevels,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import Button from "@mui/material/Button";
import { useRef, useState } from "react";

import { actionPendingMessages } from "config/actionPendingMessages";
import { routePaths } from "config/paths";
import { merchantPageMessages, merchantText } from "config/merchantText";
import { DeleteConfirmationDialog } from "molecules/ui/OperationFeedbackDialogs";
import { SectionCard } from "molecules/ui/SectionCard";
import { useActionConfirmDialog } from "molecules/ui/useActionConfirmDialog/useActionConfirmDialog";
import { MerchantDisplayNameFeedback } from "organisms/merchants/MerchantDisplayNameFeedback/MerchantDisplayNameFeedback";
import { MerchantEditForm } from "organisms/merchants/MerchantEditForm/MerchantEditForm";
import { MerchantMergeSection } from "organisms/merchants/MerchantMergeSection/MerchantMergeSection";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { designTokens } from "theme/theme";
import type {
  Merchant,
  MerchantIconStateAction,
  MerchantMergeOptionsLoadAction,
  MerchantStateAction,
  MerchantTag,
} from "types/merchants";

import { useMerchantsActionState } from "./useMerchantsActionState";

type MerchantEditTemplateProps = {
  archiveMerchantAction: MerchantStateAction;
  fetchIconAction: MerchantIconStateAction;
  avatarImageActions?: EntityAvatarImageActions;
  ledgerId: string;
  loadMergeOptionsAction: MerchantMergeOptionsLoadAction;
  merchant: Merchant;
  mergeMerchantsAction: MerchantStateAction;
  /** 从商家详情页进来时（#1502）：返回与保存后都回到详情页。 */
  returnTo?: string | null;
  tags: MerchantTag[];
  updateMerchantAction: MerchantStateAction;
};

export function MerchantEditTemplate({
  archiveMerchantAction,
  fetchIconAction,
  avatarImageActions,
  ledgerId,
  loadMergeOptionsAction,
  merchant,
  mergeMerchantsAction,
  returnTo = null,
  tags,
  updateMerchantAction,
}: MerchantEditTemplateProps) {
  const [dirty, setDirty] = useState(false);
  const guard = useUnsavedChangesGuard({
    isDirty: dirty,
    saveFormId: "merchant-edit-form",
  });
  const archiveFormRef = useRef<HTMLFormElement>(null);
  const update = useMerchantsActionState(
    (state, data) =>
      guard.runSaveAction(data, (values) =>
        updateMerchantAction(state, values),
      ),
    { merchantId: merchant.id, operation: "update" },
  );
  const archive = useMerchantsActionState(archiveMerchantAction, {
    merchantId: merchant.id,
    operation: "archive",
    runAction: guard.runAction,
  });
  const merge = useMerchantsActionState(mergeMerchantsAction, {
    merchantId: merchant.id,
    operation: "merge",
    runAction: guard.runAction,
  });
  const archiveConfirmation = useActionConfirmDialog({
    pending: archive.pending,
    state: archive.state,
    submit: () => archiveFormRef.current?.requestSubmit(),
  });

  return (
    <BackLayerScope level={transactionBackLayerLevels.pageOverlay}>
      <SettingsPageLayout
        action={
          <form action={archive.action} ref={archiveFormRef}>
            <input name="merchantId" type="hidden" value={merchant.id} />
            <MerchantArchiveButton
              disabled={archive.pending}
              onClick={archiveConfirmation.show}
            />
          </form>
        }
        back={
          returnTo
            ? { href: returnTo, label: merchantPageMessages.back }
            : {
                href: routePaths.merchants,
                label: merchantPageMessages.backToMerchants,
              }
        }
        title={merchantText.edit}
      >
        <SectionCard sx={{ p: { xs: 2, sm: 3 } }}>
          <MerchantEditForm
            action={update.action}
            id="merchant-edit-form"
            onDirtyChange={setDirty}
            savedKey={update.state.successKey}
            fetchIconAction={fetchIconAction}
            avatarImageActions={avatarImageActions}
            ledgerId={ledgerId}
            merchant={merchant}
            pending={update.pending}
            returnTo={returnTo}
            tags={tags}
          />
        </SectionCard>

        <MerchantMergeSection
          loadOptionsAction={loadMergeOptionsAction}
          mergeAction={merge.action}
          mergePending={merge.pending}
          mergeState={merge.state}
          source={{
            displayName: merchant.display_name,
            iconUrl: merchant.icon_url,
            id: merchant.id,
            name: merchant.name,
          }}
        />

        <MerchantDisplayNameFeedback
          state={update.state}
          errorTitle={merchantText.editErrorTitle}
        />
        <DeleteConfirmationDialog
          {...archiveConfirmation.dialogProps}
          confirmLabel={merchantText.archive}
          pendingLabel={actionPendingMessages.remove}
          title={merchantText.archiveConfirmTitle}
        />
        <UnsavedChangesDialog {...guard.dialogProps} />
      </SettingsPageLayout>
    </BackLayerScope>
  );
}

/** 商家编辑页右上角的「删除」；加载画面里也直接显示。 */
export function MerchantArchiveButton({
  disabled = false,
  onClick,
}: {
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <Button
      color="error"
      disabled={disabled}
      onClick={onClick}
      size="small"
      sx={{ borderRadius: `${designTokens.radius.full}px` }}
      type="button"
      variant="outlined"
    >
      {merchantText.archive}
    </Button>
  );
}
