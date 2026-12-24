"use client";

import { useState } from "react";
import { useDirtySnapshot } from "molecules/ui/UnsavedChangesDialog/useDirtySnapshot";
import Stack from "@mui/material/Stack";

import { merchantText } from "config/merchantText";
import { actionPendingMessages } from "config/actionPendingMessages";
import { routePaths } from "config/paths";
import { PageFormActions } from "molecules/ui/PageFormActions/PageFormActions";
import { MerchantDisplayNameField } from "organisms/merchants/MerchantDisplayNameField/MerchantDisplayNameField";
import { useMerchantAliasDraft } from "organisms/merchants/MerchantDisplayNameField/useMerchantAliasDraft";
import { MerchantDetailsFields } from "organisms/merchants/MerchantDetailsFields/MerchantDetailsFields";
import { MerchantTagsField } from "organisms/merchants/MerchantTagsField/MerchantTagsField";
import { useMerchantDetails } from "organisms/merchants/useMerchantDetails";
import type { ServerAction } from "types/actions";
import type { MerchantIconStateAction, MerchantTag } from "types/merchants";

type MerchantFormProps = {
  action: ServerAction;
  fetchIconAction: MerchantIconStateAction;
  initialName?: string;
  initialTagIds?: string[];
  ledgerId: string;
  onCancel?: () => void;
  id?: string;
  onDirtyChange?: (dirty: boolean) => void;
  pending?: boolean;
  // 新增成功或取消后返回的站内路径（例如记一笔），由服务端再次校验。
  returnTo?: string | null;
  tags?: MerchantTag[];
};

export function MerchantForm({
  action,
  fetchIconAction,
  initialName,
  initialTagIds,
  ledgerId,
  onCancel,
  id,
  onDirtyChange,
  pending = false,
  returnTo = null,
  tags = [],
}: MerchantFormProps) {
  const details = useMerchantDetails({ name: initialName });
  const aliasDraft = useMerchantAliasDraft();

  const [tagIds, setTagIds] = useState<string[]>(() =>
    [...(initialTagIds ?? [])].sort(),
  );
  useDirtySnapshot(
    JSON.stringify([details.snapshot, tagIds, aliasDraft.snapshot]),
    onDirtyChange ?? null,
    true,
  );
  return (
    <Stack component="form" id={id} action={action} spacing={2.5} useFlexGap>
      {returnTo ? (
        <input name="returnTo" readOnly type="hidden" value={returnTo} />
      ) : null}
      <MerchantDetailsFields
        previewIconUrl={details.previewIconUrl}
        fetchIconAction={fetchIconAction}
        ledgerId={ledgerId}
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
        tags={tags}
        initialTagIds={initialTagIds}
        onSelectionChange={setTagIds}
      />
      <PageFormActions
        {...(onCancel
          ? { onCancel }
          : { cancelHref: returnTo ?? routePaths.merchants })}
        cancelLabel={merchantText.cancel}
        pending={pending}
        pendingLabel={actionPendingMessages.create}
        submitLabel={merchantText.saveMerchant}
      />
    </Stack>
  );
}
