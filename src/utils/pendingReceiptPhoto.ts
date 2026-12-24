/**
 * 首页「拍照记账」选好的照片交给记一笔（#1420）：页面内跳转时保留在内存里，
 * 记一笔打开时读出、挂载后清掉；刷新页面后就没有了。
 */
let pendingPhoto: File | null = null;

export function setPendingReceiptPhoto(file: File) {
  pendingPhoto = file;
}

export function peekPendingReceiptPhoto() {
  return pendingPhoto;
}

export function clearPendingReceiptPhoto() {
  pendingPhoto = null;
}
