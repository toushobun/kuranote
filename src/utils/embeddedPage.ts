/**
 * 管理页叠在记账页上面时（记账抽屉设置菜单的「管理商家 / 管理分类」），
 * 管理页在 iframe 里以同一个应用打开，记账页留在下面不卸载，填到一半的小票不会丢。
 * 这里集中定义 iframe 内外两侧的约定。
 */

/** iframe 内的页面在 <html> 上带这个属性：隐藏底部导航，返回「我的」的返回键改为关闭叠层。 */
export const embeddedPageAttribute = "data-embedded-page";

/**
 * 在 <head> 里同步执行，首屏绘制前就打上属性，避免底部导航闪一下。
 * 叠层外框已经避开状态栏，iframe 内的安全区归零，顶部不再重复留白。
 */
export const embeddedPageInitScript = `if(window.self!==window.top){var r=document.documentElement;r.setAttribute("${embeddedPageAttribute}","");r.style.setProperty("--app-safe-area-inset-top","0px")}`;

/** iframe 内的页面请求外层关闭叠层的消息类型。 */
export const closeEmbeddedPageMessageType = "kuranote:close-embedded-page";

/** 选择器前缀：只在叠层 iframe 里生效的样式。 */
export const embeddedPageSelector = `html[${embeddedPageAttribute}]`;

export function isEmbeddedPage(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.hasAttribute(embeddedPageAttribute)
  );
}

export function requestEmbeddedPageClose() {
  window.parent.postMessage(
    { type: closeEmbeddedPageMessageType },
    window.location.origin,
  );
}

/** 外层只接受同源 iframe 发来的关闭请求。 */
export function isEmbeddedPageCloseMessage(event: MessageEvent): boolean {
  return (
    event.origin === window.location.origin &&
    typeof event.data === "object" &&
    event.data !== null &&
    (event.data as { type?: unknown }).type === closeEmbeddedPageMessageType
  );
}
