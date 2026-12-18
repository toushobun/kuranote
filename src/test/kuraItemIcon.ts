/** 找到 KuraItemIcon 按图标 key 渲染出的图片。 */
export function findKuraItemIcon(container: ParentNode, name: string) {
  return container.querySelector(`img[data-icon="${name}"]`);
}
