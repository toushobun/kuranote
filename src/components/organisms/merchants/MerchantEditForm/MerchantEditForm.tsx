"use client";

import type { EntityAvatarImageActions } from "types/actions";
import Stack from "@mui/material/Stack";
import { useState } from "react";
import { useDirtySnapshot } from "molecules/ui/UnsavedChangesDialog/useDirtySnapshot";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import { actionPendingMessages } from "config/actionPendingMessages";
import { merchantText } from "config/merchantText";
import { MerchantDisplayNameField } from "organisms/merchants/MerchantDisplayNameField/MerchantDisplayNameField";
import { useMerchantAliasDraft } from "organisms/merchants/MerchantDisplayNameField/useMerchantAliasDraft";
import { MerchantDetailsFields } from "organisms/merchants/MerchantDetailsFields/MerchantDetailsFields";
import { MerchantTagsField } from "organisms/merchants/MerchantTagsField/MerchantTagsField";
import { useMerchantDetails } from "organisms/merchants/useMerchantDetails";
import { designTokens } from "theme/theme";
import type { ServerAction } from "types/actions";
import type {
  Merchant,
  MerchantIconStateAction,
  MerchantTag,
} from "types/merchants";

type MerchantEditFormProps = {
  action: ServerAction;
  id?: string;
  onDirtyChange?: (dirty: boolean) => void;
  savedKey?: string;
  fetchIconAction: MerchantIconStateAction;
  avatarImageActions?: EntityAvatarImageActions;
  ledgerId: string;
  merchant: Merchant;
  pending?: boolean;
  /** 保存后回到的页面（如商家详情页，#1502）。 */
  returnTo?: string | null;
  tags?: MerchantTag[];
};

export function MerchantEditForm({
  action,
  id,
  onDirtyChange,
  savedKey,
  fetchIconAction,
  avatarImageActions,
  ledgerId,
  merchant,
  pending = false,
  returnTo = null,
  tags = [],
}: MerchantEditFormProps) {
  const details = useMerchantDetails({
    previewIconUrl: merchant.icon_url ?? "",
    name: merchant.name,
    note: merchant.note ?? "",
    websiteUrl: merchant.website_url ?? "",
  });
  const aliasDraft = useMerchantAliasDraft(merchant.aliases);
  const [tagIds, setTagIds] = useState(() =>
    merchant.tags.map((tag) => tag.id).sort(),
  );

  useDirtySnapshot(
    JSON.stringify([details.snapshot, tagIds, aliasDraft.snapshot]),
    onDirtyChange ?? null,
    true,
    savedKey,
  );

  return (
    <Stack component="form" id={id} action={action} spacing={2.5} useFlexGap>
      <input name="merchantId" type="hidden" value={merchant.id} />
      {returnTo ? (
        <input name="returnTo" readOnly type="hidden" value={returnTo} />
      ) : null}
      <Stack
        component="fieldset"
        spacing={2.5}
        disabled={pending}
        sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}
      >
        <MerchantDetailsFields
          fetchIconAction={fetchIconAction}
          avatarImageActions={avatarImageActions}
          previewIconUrl={details.previewIconUrl}
          ledgerId={ledgerId}
          merchantId={merchant.id}
          name={details.name}
          note={details.note}
          onPreviewIconChange={details.setPreviewIconUrl}
          onNameChange={details.setName}
          onNoteChange={details.setNote}
          onWebsiteUrlChange={details.setWebsiteUrl}
          websiteUrl={details.websiteUrl}
          displayNameField={
            <MerchantDisplayNameField
              draft={aliasDraft}
              merchantName={details.name}
              pending={pending}
            />
          }
        />
        <MerchantTagsField
          onSelectionChange={setTagIds}
          initialTagIds={merchant.tags.map((tag) => tag.id)}
          tags={tags}
        />
        <MerchantSaveButton pending={pending} />
      </Stack>
    </Stack>
  );
}

/** 商家编辑表单底部的保存按钮；加载画面里也直接显示。 */
export function MerchantSaveButton({ pending = false }: { pending?: boolean }) {
  return (
    <ActionButton
      pending={pending}
      pendingLabel={actionPendingMessages.save}
      fullWidth
      sx={{ borderRadius: `${designTokens.radius.full}px` }}
      type="submit"
      variant="contained"
    >
      {merchantText.save}
    </ActionButton>
  );
}
