"use client";

import type { EntityAvatarImageActions } from "types/actions";
import { useState, type FormEvent } from "react";

import { newMerchantAliasIdPrefix } from "organisms/merchants/MerchantDisplayNameDrawer/MerchantDisplayNameDrawer";
import { MerchantPresetMatchHint } from "organisms/merchants/MerchantPresetMatchHint/MerchantPresetMatchHint";
import { useMerchantPresetMatch } from "organisms/merchants/MerchantPresetMatchHint/useMerchantPresetMatch";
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
import type {
  MerchantIconStateAction,
  MerchantPresetMatchAction,
  MerchantTag,
} from "types/merchants";
import type { MerchantPresetMatch } from "internal/merchant";
import { normalizeSearchText } from "utils/merchants";

type MerchantFormProps = {
  action: ServerAction;
  fetchIconAction: MerchantIconStateAction;
  avatarImageActions?: EntityAvatarImageActions;
  initialName?: string;
  initialTagIds?: string[];
  ledgerId: string;
  /** 名称对上还没添加的预设商家时显示提醒卡片（#1505）。 */
  matchPresetAction?: MerchantPresetMatchAction;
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
  avatarImageActions,
  initialName,
  initialTagIds,
  ledgerId,
  matchPresetAction,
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
  // 填进表单后分类选择要换成预设的分类：换 key 让分类区按新的初始值重来。
  const [tagFieldVersion, setTagFieldVersion] = useState(0);
  const [addingPresetKey, setAddingPresetKey] = useState<string | null>(null);
  const presetMatch = useMerchantPresetMatch(details.name, matchPresetAction);
  // 每次提交记下是哪个按钮：「直接添加」只在自己身上转圈。
  function rememberSubmitter(event: FormEvent<HTMLFormElement>) {
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    setAddingPresetKey(
      submitter instanceof HTMLButtonElement && submitter.name === "presetKey"
        ? submitter.value
        : null,
    );
  }

  function fillPreset(match: MerchantPresetMatch) {
    details.setName(match.name);
    details.setWebsiteUrl(match.websiteUrl ?? "");
    details.setPreviewIconUrl(match.iconUrl ?? "");
    aliasDraft.apply(
      match.aliases.map((alias, index) => ({
        alias,
        id: `${newMerchantAliasIdPrefix}preset-${index}`,
      })),
      null,
    );
    const presetTagNames = new Set(match.tagNames.map(normalizeSearchText));
    setTagIds(
      tags
        .filter((tag) => presetTagNames.has(normalizeSearchText(tag.name)))
        .map((tag) => tag.id)
        .sort(),
    );
    setTagFieldVersion((version) => version + 1);
    presetMatch.hide(match.key);
  }
  useDirtySnapshot(
    JSON.stringify([details.snapshot, tagIds, aliasDraft.snapshot]),
    onDirtyChange ?? null,
    true,
  );
  return (
    <Stack
      component="form"
      id={id}
      action={action}
      onSubmit={rememberSubmitter}
      spacing={2.5}
      useFlexGap
    >
      {returnTo ? (
        <input name="returnTo" readOnly type="hidden" value={returnTo} />
      ) : null}
      <MerchantDetailsFields
        previewIconUrl={details.previewIconUrl}
        fetchIconAction={fetchIconAction}
        avatarImageActions={avatarImageActions}
        ledgerId={ledgerId}
        name={details.name}
        note={details.note}
        onPreviewIconChange={details.setPreviewIconUrl}
        onNameChange={details.setName}
        onNoteChange={details.setNote}
        onWebsiteUrlChange={details.setWebsiteUrl}
        websiteUrl={details.websiteUrl}
        nameStatus={presetMatch.status}
        nameHint={
          presetMatch.match ? (
            <MerchantPresetMatchHint
              adding={pending && addingPresetKey === presetMatch.match.key}
              match={presetMatch.match}
              onDismiss={() => presetMatch.hide(presetMatch.match!.key)}
              onFill={() => fillPreset(presetMatch.match!)}
              pending={pending}
            />
          ) : null
        }
        displayNameField={
          <MerchantDisplayNameField
            draft={aliasDraft}
            merchantName={details.name}
            pending={pending}
          />
        }
      />
      <MerchantTagsField
        key={tagFieldVersion}
        tags={tags}
        initialTagIds={tagIds}
        onSelectionChange={setTagIds}
      />
      <PageFormActions
        {...(onCancel
          ? { onCancel }
          : { cancelHref: returnTo ?? routePaths.merchants })}
        cancelLabel={merchantText.cancel}
        pending={pending && !addingPresetKey}
        pendingLabel={actionPendingMessages.create}
        submitDisabled={presetMatch.status === "exists"}
        submitLabel={merchantText.saveMerchant}
      />
    </Stack>
  );
}
