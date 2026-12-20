import {
  importJobPhotoChunkMaxBytes,
  type EmbeddedWorksheetPhoto,
  type ImportExecutionUnit,
  type ImportHolderMapping,
  type ImportJobPayload,
  type ImportJobPayloadUnit,
  type ImportJobPhotoRef,
} from "internal/dataImport";
import type { ImportRowOriginResolver } from "utils/groupDataImportIssues";
import { prepareReceiptPhoto } from "utils/transactionPhotoUpload";

export type ImportJobUpload = {
  payload: ImportJobPayload;
  /** 压缩后的照片按块拼接；照片位置记录在 payload 的 photos 里。 */
  photoChunks: Blob[];
};

/**
 * 后台导入（#1242）开始前在浏览器里做的准备：压缩照片、按块拼接，
 * 并把随手记的行号换算成原文件的表名与行号，一起写进上传内容。
 */
export async function buildImportJobUpload({
  compress = prepareReceiptPhoto,
  holderMapping,
  onPhotoPrepared,
  photosByRow,
  rowOrigin,
  units,
}: {
  compress?: typeof prepareReceiptPhoto;
  holderMapping: ImportHolderMapping;
  onPhotoPrepared?: () => void;
  photosByRow: ReadonlyMap<number, EmbeddedWorksheetPhoto[]>;
  rowOrigin?: ImportRowOriginResolver;
  units: ImportExecutionUnit[];
}): Promise<ImportJobUpload> {
  const chunks: Blob[][] = [];
  let chunkSize = importJobPhotoChunkMaxBytes;

  function append(blob: Blob): [chunk: number, offset: number] {
    if (chunkSize + blob.size > importJobPhotoChunkMaxBytes) {
      chunks.push([]);
      chunkSize = 0;
    }
    const offset = chunkSize;
    chunks[chunks.length - 1].push(blob);
    chunkSize += blob.size;
    return [chunks.length - 1, offset];
  }

  const entries: ImportJobPayloadUnit[] = [];
  for (const unit of units) {
    const rowNumbers =
      unit.kind === "incomeExpense"
        ? unit.group.rowNumbers
        : [unit.row.rowNumber];
    const origins = rowOrigin
      ? rowNumbers.flatMap((row) => {
          const origin = rowOrigin(unit.kind, row);
          return origin ? [origin] : [];
        })
      : [];
    const photos =
      unit.kind === "incomeExpense"
        ? (photosByRow.get(rowNumbers[0]) ?? [])
        : [];
    const refs: ImportJobPhotoRef[] = [];
    let photoFailed = false;
    for (const photo of photos) {
      try {
        const { full, thumbnail } = await compress(
          new Blob([new Uint8Array(photo.bytes)], { type: photo.mimeType }),
        );
        // 同一张照片的大图与缩略图放在同一块里。
        if (
          chunkSize + full.blob.size + thumbnail.blob.size >
          importJobPhotoChunkMaxBytes
        )
          chunkSize = importJobPhotoChunkMaxBytes;
        const [chunk, fullOffset] = append(full.blob);
        const [, thumbnailOffset] = append(thumbnail.blob);
        refs.push({
          chunk,
          full: [fullOffset, full.blob.size],
          height: full.height,
          thumbnail: [thumbnailOffset, thumbnail.blob.size],
          width: full.width,
        });
        onPhotoPrepared?.();
      } catch {
        // 一张失败就跳过整笔账单，与原来的导入规则一致。
        photoFailed = true;
        break;
      }
    }
    entries.push({
      photoFailed,
      photos: photoFailed ? [] : refs,
      rowOrigins: origins.length ? origins : null,
      unit,
    });
  }

  return {
    payload: {
      holderMapping,
      timeZoneOffsetMinutes: new Date().getTimezoneOffset(),
      units: entries,
    },
    photoChunks: chunks.map(
      (parts) => new Blob(parts, { type: "application/octet-stream" }),
    ),
  };
}
