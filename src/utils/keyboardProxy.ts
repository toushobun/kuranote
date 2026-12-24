/**
 * 点按钮跳到带输入框的新页面时，让 iPhone 直接弹出键盘（#1373）。
 * iOS 只在用户点按的同一时刻聚焦输入框才弹键盘，新页面挂载后 autoFocus 已不算点按，
 * 所以点按时先聚焦一个看不见的临时输入框把键盘弹出来，新页面的输入框聚焦后键盘自然转给它，再删掉临时输入框。
 */
const proxyAttribute = "data-keyboard-proxy";
// 新页面迟迟没有接手时（跳转失败等）收起键盘、删掉临时输入框。
const proxyTimeoutMs = 3000;

export function openKeyboardBeforeNavigation() {
  releaseKeyboardProxy();
  const input = document.createElement("input");
  input.setAttribute(proxyAttribute, "");
  input.setAttribute("aria-hidden", "true");
  input.tabIndex = -1;
  // 字号 16px 以上 iOS 才不会放大页面；放在屏幕顶部，避免聚焦时页面滚动。
  Object.assign(input.style, {
    fontSize: "16px",
    left: "0",
    opacity: "0",
    pointerEvents: "none",
    position: "fixed",
    top: "0",
    width: "1px",
  });
  document.body.appendChild(input);
  input.focus({ preventScroll: true });
  window.setTimeout(() => {
    if (input.isConnected) {
      input.blur();
      input.remove();
    }
  }, proxyTimeoutMs);
}

/** 新页面的输入框聚焦后调用：删掉临时输入框（键盘已转给真正的输入框）。 */
export function releaseKeyboardProxy() {
  document
    .querySelectorAll(`[${proxyAttribute}]`)
    .forEach((element) => element.remove());
}
