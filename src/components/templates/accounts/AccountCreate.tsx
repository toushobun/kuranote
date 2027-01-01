"use client";

import type { EntityAvatarImageActions } from "types/actions";
import type { WebsiteIconStateAction } from "types/actions";
import {
  BackLayerScope,
  transactionBackLayerLevels,
} from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { useUnsavedChangesForm } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesForm";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { useCreateAction } from "molecules/ui/useCreateAction/useCreateAction";

import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { ActionFailureFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { AccountForm } from "organisms/accounts/AccountForm/AccountForm";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
import { TransactionAmountKeypadLauncher } from "organisms/transactions/TransactionAmountKeypadLauncher/TransactionAmountKeypadLauncher";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  AccountHolderOption,
  AccountPlaceholderHolderOption,
  AccountStateAction,
} from "types/accounts";

export type AccountCreateTemplateProps = {
  onCancel?: () => void;
  formId?: string;
  onDirtyChange?: (dirty: boolean) => void;
  onCreated?: (
    entity: NonNullable<
      import("types/accounts").AccountActionState["createdAccount"]
    >,
  ) => void;
  baseCurrency: string;
  canWriteTransactions?: boolean;
  fetchIconAction?: WebsiteIconStateAction;
  avatarImageActions?: EntityAvatarImageActions;
  createAccountAction: AccountStateAction;
  holderOptions: AccountHolderOption[];
  placeholderHolderOptions?: AccountPlaceholderHolderOption[];
  /** 从记一笔等页面进入时的来源路径：保存和取消均直接返回这里。 */
  returnTo?: string | null;
};

export function AccountCreateTemplate(props: AccountCreateTemplateProps) {
  const formId = "create-account-form";
  const guard = useUnsavedChangesForm(formId, props.createAccountAction);
  return (
    <BackLayerScope level={transactionBackLayerLevels.pageOverlay}>
      <SettingsPageLayout
        back={{
          href: props.returnTo ?? routePaths.accounts,
          label: props.returnTo
            ? translate("account.form.back")
            : translate("account.form.backToAccounts"),
        }}
        title={translate("account.form.createTitle")}
      >
        <AccountCreateBody
          {...props}
          formId={formId}
          onDirtyChange={guard.onDirtyChange}
          createAccountAction={guard.action}
        />
        <UnsavedChangesDialog {...guard.dialogProps} />
      </SettingsPageLayout>
    </BackLayerScope>
  );
}

export function AccountCreateBody({
  baseCurrency,
  canWriteTransactions = true,
  fetchIconAction,
  avatarImageActions,
  createAccountAction,
  holderOptions,
  placeholderHolderOptions = [],
  returnTo = null,
  onCancel,
  formId,
  onDirtyChange,
  onCreated,
}: AccountCreateTemplateProps) {
  const [state, formAction, pending] = useCreateAction(
    createAccountAction,
    {},
    (value) => value.createdAccount,
    onCreated,
  );

  return (
    <>
      <AccountForm
        fetchIconAction={fetchIconAction}
        avatarImageActions={avatarImageActions}
        id={formId}
        onDirtyChange={onDirtyChange}
        action={formAction}
        defaultCurrency={baseCurrency}
        holderOptions={holderOptions}
        pending={pending}
        placeholderHolderOptions={placeholderHolderOptions}
        onCancel={onCancel}
        returnTo={returnTo}
      />
      {/* 初始金额输入框沿用记账的金额键盘。 */}
      {canWriteTransactions ? <TransactionAmountKeypadLauncher /> : null}
      <ActionFailureFeedback
        aboveModal
        bottomOffset={bottomNavigationLayout.feedbackBottomOffset}
        state={state}
        title={translate("account.form.createErrorTitle")}
      />
    </>
  );
}
