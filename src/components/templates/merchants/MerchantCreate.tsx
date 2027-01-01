"use client";
import type { EntityAvatarImageActions } from "types/actions";
import { useUnsavedChangesForm } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesForm";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { useCreateAction } from "molecules/ui/useCreateAction/useCreateAction";

import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { SectionCard } from "molecules/ui/SectionCard";
import { MerchantFailureFeedback } from "organisms/merchants/MerchantFailureFeedback/MerchantFailureFeedback";
import { MerchantForm } from "organisms/merchants/MerchantForm/MerchantForm";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import type {
  MerchantIconStateAction,
  MerchantPresetMatchAction,
  MerchantStateAction,
  MerchantTag,
} from "types/merchants";

export type MerchantCreateTemplateProps = {
  onCancel?: () => void;
  formId?: string;
  onDirtyChange?: (dirty: boolean) => void;
  onCreated?: (
    entity: NonNullable<
      import("types/merchants").MerchantActionState["createdMerchant"]
    >,
  ) => void;
  createMerchantAction: MerchantStateAction;
  fetchIconAction: MerchantIconStateAction;
  avatarImageActions?: EntityAvatarImageActions;
  /** 从记一笔搜索不到时带来的关键词，预填到商家名称。 */
  initialName?: string;
  ledgerId: string;
  /** 名称对上还没添加的预设商家时提醒（#1505）。 */
  matchPresetAction: MerchantPresetMatchAction;
  returnTo?: string | null;
  tags: MerchantTag[];
};

export function MerchantCreateTemplate(props: MerchantCreateTemplateProps) {
  const formId = "create-merchant-form";
  const guard = useUnsavedChangesForm(formId, props.createMerchantAction);
  return (
    <SettingsPageLayout
      back={{
        href: props.returnTo ?? routePaths.merchants,
        label: props.returnTo
          ? translate("merchant.page.back")
          : translate("merchant.page.backToMerchants"),
      }}
      title={translate("merchant.create")}
    >
      <MerchantCreateBody
        {...props}
        formId={formId}
        onDirtyChange={guard.onDirtyChange}
        createMerchantAction={guard.action}
      />
      <UnsavedChangesDialog {...guard.dialogProps} />
    </SettingsPageLayout>
  );
}

export function MerchantCreateBody({
  createMerchantAction,
  fetchIconAction,
  avatarImageActions,
  initialName,
  ledgerId,
  matchPresetAction,
  returnTo = null,
  onCancel,
  formId,
  onDirtyChange,
  onCreated,
  tags,
}: MerchantCreateTemplateProps) {
  const [state, formAction, pending] = useCreateAction(
    createMerchantAction,
    {},
    (value: import("types/merchants").MerchantActionState) =>
      value.createdMerchant,
    onCreated,
  );

  return (
    <>
      <SectionCard sx={{ p: { xs: 2, sm: 3 } }}>
        <MerchantForm
          id={formId}
          onDirtyChange={onDirtyChange}
          action={formAction}
          fetchIconAction={fetchIconAction}
          avatarImageActions={avatarImageActions}
          initialName={initialName}
          ledgerId={ledgerId}
          matchPresetAction={matchPresetAction}
          pending={pending}
          onCancel={onCancel}
          returnTo={returnTo}
          tags={tags}
        />
      </SectionCard>
      <MerchantFailureFeedback
        state={state}
        title={translate("merchant.createErrorTitle")}
      />
    </>
  );
}
