/** 在浏览器里把内容存成文件（触发下载）。 */
export function saveFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  try {
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    // 延后释放，给浏览器接管下载留出时间。
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export const xlsxMimeType =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
