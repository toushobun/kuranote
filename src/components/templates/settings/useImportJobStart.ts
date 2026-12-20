"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { importJobHref, importJobRunApiPath } from "config/paths";
import { createClient } from "lib/supabase/client";
import {
  importJobFileBucket,
  importJobMessages,
  importJobPayloadFileName,
  importJobPhotoChunkFileName,
  type EmbeddedWorksheetPhoto,
  type ImportExecutionUnit,
  type ImportHolderMapping,
  type ImportJobSource,
} from "internal/dataImport";
import type {
  CreateImportJobAction,
  StartImportJobAction,
} from "types/dataImport";
import type { ImportRowOriginResolver } from "utils/groupDataImportIssues";
import { buildImportJobUpload } from "utils/importJobUpload";

/** 只显示自己给出的安全文案，不把网络异常的原始信息带到画面上。 */
class ImportJobStartError extends Error {}

export type ImportJobStartInput = {
  fileName: string;
  holderMapping: ImportHolderMapping;
  photosByRow: ReadonlyMap<number, EmbeddedWorksheetPhoto[]>;
  rowOrigin?: ImportRowOriginResolver;
  units: ImportExecutionUnit[];
};

export type ImportJobStartPhase =
  | { kind: "photos"; done: number; total: number }
  | { kind: "uploading" };

/**
 * 「开始导入」（#1242）：压缩照片、上传导入内容、开始后台任务，然后转到进度页。
 * 只有这一步需要停留在页面上，之后离开页面或切到其他 App 都不影响导入。
 */
export function useImportJobStart({
  createJobAction,
  ledgerId,
  source,
  startJobAction,
}: {
  createJobAction: CreateImportJobAction;
  ledgerId: string;
  source: ImportJobSource;
  startJobAction: StartImportJobAction;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<ImportJobStartPhase | null>(null);
  const [error, setError] = useState<string | null>(null);

  function resetStart() {
    setError(null);
  }

  async function start({
    fileName,
    holderMapping,
    photosByRow,
    rowOrigin,
    units,
  }: ImportJobStartInput) {
    if (phase || units.length === 0) return;
    setError(null);
    const totalPhotos = units.reduce(
      (total, unit) =>
        total +
        (unit.kind === "incomeExpense"
          ? (photosByRow.get(unit.group.rowNumbers[0])?.length ?? 0)
          : 0),
      0,
    );
    let donePhotos = 0;
    setPhase(
      totalPhotos > 0
        ? { done: 0, kind: "photos", total: totalPhotos }
        : { kind: "uploading" },
    );
    try {
      const upload = await buildImportJobUpload({
        holderMapping,
        onPhotoPrepared: () => {
          donePhotos += 1;
          setPhase({ done: donePhotos, kind: "photos", total: totalPhotos });
        },
        photosByRow,
        rowOrigin,
        units,
      });
      setPhase({ kind: "uploading" });
      const created = await createJobAction({
        fileName,
        photoChunkCount: upload.photoChunks.length,
        source,
      });
      if (!created.jobId || !created.folder) {
        throw new ImportJobStartError(
          created.error ?? importJobMessages.startFailed,
        );
      }
      const storage = createClient().storage.from(importJobFileBucket);
      const files = [
        {
          body: new Blob([JSON.stringify(upload.payload)], {
            type: "application/json",
          }),
          name: importJobPayloadFileName,
        },
        ...upload.photoChunks.map((body, chunk) => ({
          body,
          name: importJobPhotoChunkFileName(chunk),
        })),
      ];
      for (const file of files) {
        const { error: uploadError } = await storage.upload(
          `${created.folder}/${file.name}`,
          file.body,
          { contentType: file.body.type },
        );
        if (uploadError)
          throw new ImportJobStartError(importJobMessages.uploadFailed);
      }
      const started = await startJobAction(created.jobId);
      if (started.error) throw new ImportJobStartError(started.error);
      // 不等执行结果：服务端立即返回，导入在后台进行。
      void fetch(importJobRunApiPath(created.jobId, ledgerId), {
        keepalive: true,
        method: "POST",
      }).catch(() => {});
      router.push(importJobHref(created.jobId));
    } catch (startError) {
      setError(
        startError instanceof ImportJobStartError
          ? startError.message
          : importJobMessages.uploadFailed,
      );
      setPhase(null);
    }
  }

  return { error, isStarting: phase !== null, phase, resetStart, start };
}
