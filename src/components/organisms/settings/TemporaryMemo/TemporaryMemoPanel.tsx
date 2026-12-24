"use client";

import FolderZipOutlinedIcon from "@mui/icons-material/FolderZipOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useRef } from "react";

import { ActionButton } from "atoms/ui/ActionButton/ActionButton";
import {
  temporaryMemoFileAccept,
  temporaryMemoLimits,
  temporaryMemoMessages as m,
} from "config/temporaryMemo";
import type { TemporaryMemoFile, TemporaryMemoView } from "internal/user";
import { OperationFeedback } from "molecules/ui/OperationFeedbackDialogs";
import { SectionCard } from "molecules/ui/SectionCard";
import { UnsavedChangesDialog } from "molecules/ui/UnsavedChangesDialog/UnsavedChangesDialog";
import { formatFileSize } from "utils/fileSize";

import { useTemporaryMemo } from "./useTemporaryMemo";

type TemporaryMemoPanelProps = {
  initialView: TemporaryMemoView;
};

export function TemporaryMemoPanel({ initialView }: TemporaryMemoPanelProps) {
  const memo = useTemporaryMemo(initialView);
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <Stack spacing={1.25}>
      <SectionCard component="section" aria-label={m.textSectionLabel}>
        <Stack spacing={1.5}>
          <TextField
            fullWidth
            helperText={m.contentHelper(memo.content.length)}
            label={m.contentLabel}
            minRows={6}
            multiline
            onChange={(event) => memo.setContent(event.target.value)}
            slotProps={{
              formHelperText: { sx: { textAlign: "right" } },
              htmlInput: { maxLength: temporaryMemoLimits.contentMaxLength },
            }}
            value={memo.content}
          />
          <TemporaryMemoSaveButton
            dirty={memo.dirty}
            onClick={() => void memo.save()}
            saving={memo.saving}
          />
        </Stack>
      </SectionCard>

      <SectionCard component="section" aria-label={m.filesSectionLabel}>
        <Stack spacing={1.5}>
          <Typography color="textSecondary" variant="body2">
            {m.filesHint}
          </Typography>
          <input
            accept={temporaryMemoFileAccept}
            data-testid="temporary-memo-file-input"
            hidden
            onChange={(event) => void memo.upload(event)}
            ref={fileInputRef}
            type="file"
          />
          <TemporaryMemoUploadButton
            onClick={() => fileInputRef.current?.click()}
            uploading={memo.uploading}
          />
          {memo.files.length === 0 ? (
            <Typography
              color="textSecondary"
              sx={{ py: 1, textAlign: "center" }}
              variant="body2"
            >
              {m.filesEmpty}
            </Typography>
          ) : (
            <Stack component="ul" spacing={1} sx={fileListSx}>
              {memo.files.map((file) => (
                <TemporaryMemoFileRow
                  file={file}
                  key={file.id}
                  onDelete={() => void memo.remove(file)}
                  onDownload={() => void memo.download(file)}
                  pendingAction={
                    memo.fileAction?.fileId === file.id
                      ? memo.fileAction.kind
                      : null
                  }
                />
              ))}
            </Stack>
          )}
        </Stack>
      </SectionCard>

      <OperationFeedback
        feedback={memo.feedback}
        onClose={memo.closeFeedback}
      />
      <UnsavedChangesDialog {...memo.guardDialogProps} />
    </Stack>
  );
}

/** 保存文字的按钮（没改动时不能按）；加载画面里也直接显示。 */
export function TemporaryMemoSaveButton({
  dirty = false,
  onClick,
  saving = false,
}: {
  dirty?: boolean;
  onClick?: () => void;
  saving?: boolean;
}) {
  return (
    <ActionButton
      disabled={!dirty}
      fullWidth
      onClick={onClick}
      pending={saving}
      pendingLabel={m.saving}
      variant="contained"
    >
      {m.save}
    </ActionButton>
  );
}

/** 上传文件的按钮；加载画面里也直接显示。 */
export function TemporaryMemoUploadButton({
  onClick,
  uploading = false,
}: {
  onClick?: () => void;
  uploading?: boolean;
}) {
  return (
    <ActionButton
      fullWidth
      onClick={onClick}
      pending={uploading}
      pendingLabel={m.uploading}
      startIcon={<UploadFileRoundedIcon />}
      variant="outlined"
    >
      {m.upload}
    </ActionButton>
  );
}

function TemporaryMemoFileRow({
  file,
  onDelete,
  onDownload,
  pendingAction,
}: {
  file: TemporaryMemoFile;
  onDelete: () => void;
  onDownload: () => void;
  pendingAction: "delete" | "download" | null;
}) {
  const Icon = file.contentType.startsWith("image/")
    ? ImageOutlinedIcon
    : FolderZipOutlinedIcon;
  const busy = pendingAction !== null;

  return (
    <Box component="li" sx={fileRowSx}>
      <Icon color="action" fontSize="small" />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap title={file.fileName} variant="body2">
          {file.fileName}
        </Typography>
        <Typography color="textSecondary" variant="caption">
          {formatFileSize(file.byteSize)}
        </Typography>
      </Box>
      <ActionButton
        disabled={busy && pendingAction !== "download"}
        onClick={onDownload}
        pending={pendingAction === "download"}
        pendingLabel={m.downloading}
        size="small"
        variant="text"
      >
        {m.download}
      </ActionButton>
      <ActionButton
        color="error"
        disabled={busy && pendingAction !== "delete"}
        onClick={onDelete}
        pending={pendingAction === "delete"}
        pendingLabel={m.deleting}
        size="small"
        variant="text"
      >
        {m.delete}
      </ActionButton>
    </Box>
  );
}

const fileListSx = { listStyle: "none", m: 0, p: 0 } as const;

const fileRowSx = {
  alignItems: "center",
  borderTop: "1px solid",
  borderColor: "divider",
  display: "flex",
  gap: 1,
  pt: 1,
} as const;
