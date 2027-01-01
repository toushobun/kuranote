"use client";

import type { EntityAvatarImageActions } from "types/actions";
import type { WebsiteIconStateAction } from "types/actions";
import {
  BackLayerScope,
  transactionBackLayerLevels,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";

import { useActionState, useState } from "react";

import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";

import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { ArchiveAccountButton } from "molecules/accounts/ArchiveAccountButton";
import { ActionFailureFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { AccountForm } from "organisms/accounts/AccountForm/AccountForm";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { TransactionAmountKeypadLauncher } from "organisms/transactions/TransactionAmountKeypadLauncher/TransactionAmountKeypadLauncher";
import {
  SettingsPageLayout,
  settingsPageActionButtonSx,
} from "templates/layout/SettingsPageLayout";
import type {
  Account,
  AccountActionState,
  AccountHolderOption,
  AccountPlaceholderHolderOption,
  AccountStateAction,
} from "types/accounts";

const archiveAccountFormId = "archive-account-form";
const editAccountFormId = "edit-account-form";

type AccountEditTemplateProps = {
  account: Account;
  archiveAccountAction: AccountStateAction;
  baseCurrency: string;
  canWriteTransactions?: boolean;
  fetchIconAction?: WebsiteIconStateAction;
  avatarImageActions?: EntityAvatarImageActions;
  holderOptions: AccountHolderOption[];
  placeholderHolderOptions?: AccountPlaceholderHolderOption[];
  /** 「返回」/ 保存后回到的网址（带筛选的账户列表）。 */
  returnTo?: string | null;
  updateAccountAction: AccountStateAction;
};

const initialAccountActionState: AccountActionState = {};

/** 编辑账户页面：与新增页同一张表单，右上角删除（归档）账户。 */
export function AccountEditTemplate({
  account,
  archiveAccountAction,
  baseCurrency,
  canWriteTransactions = true,
  fetchIconAction,
  avatarImageActions,
  holderOptions,
  placeholderHolderOptions = [],
  returnTo = null,
  updateAccountAction,
}: AccountEditTemplateProps) {
  const [isDirty, setIsDirty] = useState(false);
  const guard = useUnsavedChangesGuard({
    isDirty,
    saveFormId: editAccountFormId,
  });
  const [updateState, updateFormAction, updatePending] = useActionState(
    (state: AccountActionState, data: FormData) =>
      guard.runSaveAction(data, (values) => updateAccountAction(state, values)),
    initialAccountActionState,
  );
  const [archiveState, archiveFormAction, archivePending] = useActionState(
    (state: AccountActionState, data: FormData) =>
      guard.runAction(() => archiveAccountAction(state, data)),
    initialAccountActionState,
  );

  return (
    <BackLayerScope level={transactionBackLayerLevels.pageOverlay}>
      <SettingsPageLayout
        action={
          <form action={archiveFormAction} id={archiveAccountFormId}>
            <input name="accountId" readOnly type="hidden" value={account.id} />
            <ArchiveAccountButton
              disabled={archivePending}
              formId={archiveAccountFormId}
              label={translate("account.form.archive")}
              pending={archivePending}
              size="small"
              state={archiveState}
              sx={settingsPageActionButtonSx}
            />
          </form>
        }
        back={{
          href: returnTo ?? routePaths.accounts,
          label: translate("account.form.backToAccounts"),
        }}
        title={translate("account.form.editTitle")}
      >
        <AccountForm
          fetchIconAction={fetchIconAction}
          avatarImageActions={avatarImageActions}
          account={account}
          action={updateFormAction}
          defaultCurrency={baseCurrency}
          holderOptions={holderOptions}
          id={editAccountFormId}
          onDirtyChange={setIsDirty}
          pending={updatePending}
          placeholderHolderOptions={placeholderHolderOptions}
          returnTo={returnTo}
        />
        {/* 当前余额输入框沿用记账的金额键盘。 */}
        {canWriteTransactions ? <TransactionAmountKeypadLauncher /> : null}
        <ActionFailureFeedback
          aboveModal
          bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
          state={updateState}
          title={translate("account.form.editErrorTitle")}
        />
        <UnsavedChangesDialog {...guard.dialogProps} />
      </SettingsPageLayout>
    </BackLayerScope>
  );
}
