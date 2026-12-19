"use client";

import { useRouter } from "next/navigation";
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
  // 经 API 写入不会清空客户端路由缓存，成功后刷新，30 秒内回到本页也是最新内容（#1171）。
  const router = useRouter();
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
      router.refresh();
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
      router.refresh();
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
    await confirm({
      cancelLabel: m.cancel,
      confirmLabel: m.deleteConfirm,
      description: m.deleteConfirmMessage(file.fileName),
      title: m.deleteConfirmTitle,
      tone: "delete",
      // 确认弹窗内等待删除结果，失败留在弹窗显示。
      action: async () => {
        setFileAction({ fileId: file.id, kind: "delete" });
        try {
          await deleteTemporaryMemoFile(file.id);
          setFiles((current) => current.filter(({ id }) => id !== file.id));
          router.refresh();
          return null;
        } catch (error) {
          return error instanceof Error ? error.message : m.deleteFailed;
        } finally {
          setFileAction(null);
        }
      },
    });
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
