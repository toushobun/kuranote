/**
 * 找到 EmojiIcon 渲染出的图片。
 * jsdom 的选择器无法匹配含 emoji 的属性值，所以逐个比较 data-emoji。
 */
export function findEmojiIconImage(container: ParentNode, emoji: string) {
  return (
    Array.from(container.querySelectorAll("img[data-emoji]")).find(
      (image) => image.getAttribute("data-emoji") === emoji,
    ) ?? null
  );
}
