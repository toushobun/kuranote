const units = ["B", "KB", "MB", "GB"] as const;

/** 文件大小显示：1024 进制，B 为整数，其余保留 1 位小数。 */
export function formatFileSize(bytes: number) {
  let value = Math.max(0, bytes);
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const text = unitIndex === 0 ? String(Math.round(value)) : value.toFixed(1);
  return `${text} ${units[unitIndex]}`;
}
