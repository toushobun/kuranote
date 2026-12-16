"use client";

import { useState, type ChangeEvent } from "react";

import { temporaryMemoMessages as m } from "config/temporaryMemo";
import type { TemporaryMemoFile, TemporaryMemoView } from "internal/user";
import type { OperationFeedbackState } from "molecules/ui/OperationFeedbackDialogs";
import { useUnsavedChangesGuard } from "molecules/ui/UnsavedChangesDialog/useUnsavedChangesGuard";
import { useConfirmDialog } from "providers/ConfirmDialogProvider/ConfirmDialogProvider";
import {
  deleteTemporaryMemoFile,
  getTemporaryMemoFileDownloadUrl,
  saveTemporaryMemoContent,
  uploadTemporaryMemoFile,
  validateTemporaryMemoFile,
} from "utils/temporaryMemoClient";

type FileAction = { fileId: string; kind: "delete" | "download" };

export function useTemporaryMemo(initial: TemporaryMemoView) {
  const [content, setContent] = useState(initial.content);
  const [savedContent, setSavedContent] = useState(initial.content);
  const [files, setFiles] = useState<TemporaryMemoFile[]>(initial.files);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileAction, setFileAction] = useState<FileAction | null>(null);
  const [feedback, setFeedback] = useState<OperationFeedbackState | null>(null);
  const confirm = useConfirmDialog();

  function fail(error: unknown, fallback: string) {
    setFeedback({
      kind: "failure",
      message: error instanceof Error ? error.message : fallback,
      title: m.failureTitle,
    });
  }

  async function save() {
    setSaving(true);
    try {
      const saved = await saveTemporaryMemoContent(content);
      setSavedContent(saved.content);
      guard.markSaved();
      setFeedback({ kind: "success", title: m.saveSuccess });
      return true;
    } catch (error) {
      fail(error, m.saveFailed);
      return false;
    } finally {
      setSaving(false);
    }
  }

  const guard = useUnsavedChangesGuard({
    disabled: saving,
    isDirty: content !== savedContent,
    saveFormId: null,
    saveOnLeave: save,
  });

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // 清空后可以再次选择同一个文件重试。
    event.target.value = "";
    if (!file) return;
    const invalid = validateTemporaryMemoFile(file);
    if (invalid) {
      fail(new Error(invalid), m.uploadFailed);
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadTemporaryMemoFile(file);
      setFiles((current) => [uploaded, ...current]);
    } catch (error) {
      fail(error, m.uploadFailed);
    } finally {
      setUploading(false);
    }
  }

  async function download(file: TemporaryMemoFile) {
    setFileAction({ fileId: file.id, kind: "download" });
    try {
      window.location.assign(await getTemporaryMemoFileDownloadUrl(file.id));
    } catch (error) {
      fail(error, m.downloadFailed);
    } finally {
      setFileAction(null);
    }
  }

  async function remove(file: TemporaryMemoFile) {
    const confirmed = await confirm({
      cancelLabel: m.cancel,
      confirmLabel: m.deleteConfirm,
      description: m.deleteConfirmMessage(file.fileName),
      title: m.deleteConfirmTitle,
      tone: "delete",
    });
    if (!confirmed) return;
    setFileAction({ fileId: file.id, kind: "delete" });
    try {
      await deleteTemporaryMemoFile(file.id);
      setFiles((current) => current.filter(({ id }) => id !== file.id));
    } catch (error) {
      fail(error, m.deleteFailed);
    } finally {
      setFileAction(null);
    }
  }

  return {
    closeFeedback: () => setFeedback(null),
    content,
    dirty: content !== savedContent,
    download,
    feedback,
    fileAction,
    files,
    guardDialogProps: guard.dialogProps,
    remove,
    save,
    saving,
    setContent,
    upload,
    uploading,
  };
}
