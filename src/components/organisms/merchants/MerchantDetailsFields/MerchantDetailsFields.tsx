"use client";

import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { EntityAvatarEditor } from "molecules/ui/EntityAvatarEditor/EntityAvatarEditor";
import { useWebsiteIconFetch } from "molecules/ui/EntityAvatarEditor/useWebsiteIconFetch";
import { WebsiteIconField } from "molecules/ui/WebsiteIconField/WebsiteIconField";
import { entityAvatarMessages } from "config/entityAvatarMessages";
import { merchantNoteMaxLength } from "config/merchantLimits";
import { merchantText } from "config/merchantText";
import type { MerchantIconStateAction } from "types/merchants";

type MerchantDetailsFieldsProps = {
  displayNameField?: ReactNode;
  fetchIconAction: MerchantIconStateAction;
  previewIconUrl: string;
  ledgerId: string;
  merchantId?: string;
  name: string;
  note: string;
  onPreviewIconChange: (url: string) => void;
  onNameChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onWebsiteUrlChange: (value: string) => void;
  websiteUrl: string;
};

export function MerchantDetailsFields({
  displayNameField,
  fetchIconAction,
  previewIconUrl,
  ledgerId,
  merchantId,
  name,
  note,
  onPreviewIconChange,
  onNameChange,
  onNoteChange,
  onWebsiteUrlChange,
  websiteUrl,
}: MerchantDetailsFieldsProps) {
  const icon = useWebsiteIconFetch({
    fetchIconAction,
    iconUrl: previewIconUrl,
    onIconUrlChange: onPreviewIconChange,
    websiteUrl,
  });

  return (
    <Stack spacing={2} useFlexGap>
      <EntityAvatarEditor
        error={icon.error}
        iconUrl={previewIconUrl}
        kind="merchant"
        name={name}
        onClear={icon.clear}
        status={icon.status}
        toneKey={merchantId ?? `new-merchant:${ledgerId}`}
      />

      <TextField
        autoComplete="organization"
        fullWidth
        label={merchantText.nameLabel}
        name="name"
        onChange={(event) => onNameChange(event.target.value)}
        placeholder={merchantText.namePlaceholder}
        required
        size="small"
        slotProps={{ htmlInput: { maxLength: 100 } }}
        value={name}
      />

      {displayNameField}

      <Stack spacing={0.5}>
        <WebsiteIconField
          label={merchantText.websiteLabel}
          placeholder={merchantText.websitePlaceholder}
          buttonLabel={entityAvatarMessages.fetch}
          websiteUrl={websiteUrl}
          loading={icon.status === "loading"}
          onWebsiteUrlChange={(value) => {
            onWebsiteUrlChange(value);
            icon.clear();
          }}
          onClick={icon.fetchIcon}
        />
        <Typography color="textSecondary" variant="body2">
          {merchantText.websiteHelper}
        </Typography>
      </Stack>

      <TextField
        fullWidth
        label={merchantText.noteLabel}
        minRows={2}
        multiline
        name="note"
        onChange={(event) => onNoteChange(event.target.value)}
        placeholder={merchantText.notePlaceholder}
        size="small"
        slotProps={{ htmlInput: { maxLength: merchantNoteMaxLength } }}
        value={note}
      />
    </Stack>
  );
}
