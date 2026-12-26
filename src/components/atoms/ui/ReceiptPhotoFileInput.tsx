"use client";

/**
 * 拍照记账（#1420）选照片用的隐藏输入框，放在 label 里：点一下由 iPhone 弹出「拍照 / 照片图库」。
 * 同一张照片可以连续选两次（选完清空）。
 */
export function ReceiptPhotoFileInput({
  onSelect,
}: {
  onSelect: (file: File) => void;
}) {
  return (
    <input
      hidden
      type="file"
      accept="image/*"
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) onSelect(file);
      }}
    />
  );
}
