"use client";

import type { EntityAvatarImageActions } from "types/actions";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ErrorRoundedIcon from "@mui/icons-material/ErrorRounded";
import CircularProgress from "@mui/material/CircularProgress";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import type { ReactNode } from "react";

import { EntityAvatarEditor } from "molecules/ui/EntityAvatarEditor/EntityAvatarEditor";
import { useWebsiteIconFetch } from "molecules/ui/EntityAvatarEditor/useWebsiteIconFetch";
import { WebsiteIconField } from "molecules/ui/WebsiteIconField/WebsiteIconField";
import { translate } from "i18n/translate";
import { merchantNoteMaxLength } from "config/merchantLimits";
import type { MerchantNameStatus } from "organisms/merchants/MerchantPresetMatchHint/useMerchantPresetMatch";
import type { MerchantIconStateAction } from "types/merchants";

type MerchantDetailsFieldsProps = {
  displayNameField?: ReactNode;
  /** 名称下方的提示，例如对上预设商家的提醒卡片（#1505）。 */
  nameHint?: ReactNode;
  /** 新增商家时边输入边检查名称的结果（#1505）。 */
  nameStatus?: MerchantNameStatus;
  fetchIconAction: MerchantIconStateAction;
  avatarImageActions?: EntityAvatarImageActions;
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
  nameHint,
  nameStatus = null,
  fetchIconAction,
  avatarImageActions,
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
    onWebsiteUrlChange,
    websiteUrl,
  });

  return (
    <Stack spacing={2} useFlexGap>
      <EntityAvatarEditor
        error={icon.error}
        iconUrl={previewIconUrl}
        imageActions={avatarImageActions}
        kind="merchant"
        name={name}
        onClear={icon.clear}
        onSelect={icon.replace}
        status={icon.status}
        toneKey={merchantId ?? `new-merchant:${ledgerId}`}
      />

      <TextField
        autoComplete="organization"
        fullWidth
        label={translate("merchant.nameLabel")}
        name="name"
        onChange={(event) => onNameChange(event.target.value)}
        placeholder={translate("merchant.namePlaceholder")}
        required
        size="small"
        error={nameStatus === "exists"}
        helperText={
          nameStatus === "exists" ? translate("merchant.nameExists") : undefined
        }
        slotProps={{
          htmlInput: { maxLength: 100 },
          input: { endAdornment: <NameStatusAdornment status={nameStatus} /> },
        }}
        value={name}
      />

      {nameHint}

      {displayNameField}

      <WebsiteIconField
        label={translate("merchant.websiteLabel")}
        placeholder={translate("merchant.websitePlaceholder")}
        buttonLabel={translate("entityAvatar.fetch")}
        websiteUrl={websiteUrl}
        loading={icon.status === "loading"}
        onWebsiteUrlChange={(value) => {
          onWebsiteUrlChange(value);
          icon.clearWebsiteIcon();
        }}
        onClick={icon.fetchIcon}
      />

      <TextField
        fullWidth
        label={translate("merchant.noteLabel")}
        minRows={2}
        multiline
        name="note"
        onChange={(event) => onNoteChange(event.target.value)}
        placeholder={translate("merchant.notePlaceholder")}
        size="small"
        slotProps={{ htmlInput: { maxLength: merchantNoteMaxLength } }}
        value={note}
      />
    </Stack>
  );
}

function NameStatusAdornment({ status }: { status: MerchantNameStatus }) {
  if (status === "checking") {
    return (
      <InputAdornment position="end">
        <CircularProgress
          aria-label={translate("merchant.nameChecking")}
          size={18}
        />
      </InputAdornment>
    );
  }
  if (!status) return null;
  const { Icon, color, label } = nameStatusIcons[status];
  return (
    <InputAdornment position="end">
      <Icon titleAccess={label} sx={{ color, fontSize: 22 }} />
    </InputAdornment>
  );
}

const nameStatusIcons = {
  available: {
    Icon: CheckCircleRoundedIcon,
    color: "success.main",
    get label() {
      return translate("merchant.nameAvailable");
    },
  },
  exists: {
    Icon: ErrorRoundedIcon,
    color: "error.main",
    get label() {
      return translate("merchant.nameExists");
    },
  },
  preset: {
    Icon: AutoAwesomeRoundedIcon,
    color: "warning.main",
    get label() {
      return translate("merchant.namePresetFound");
    },
  },
} as const;
