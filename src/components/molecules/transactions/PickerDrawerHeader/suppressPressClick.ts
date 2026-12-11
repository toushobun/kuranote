/** 按下结束后多久内仍拦截 click（iOS 抬起手指后才派发 click）。 */
const CLICK_AFTER_RELEASE_MS = 400;

/**
 * 拦截本次按下（pointerdown → pointerup）产生的 click。
 *
 * 在按下时就关闭浮层后，遮罩可能在抬起手指前消失，
 * 这次按压的 click 会落到下面的内容上（误选商家/分类），这里把它吞掉。
 */
export function suppressPressClick(): void {
  let timer: number | undefined;

  const cleanup = () => {
    window.removeEventListener("click", swallow, true);
    window.removeEventListener("pointerup", release, true);
    window.removeEventListener("pointercancel", cleanup, true);
    window.clearTimeout(timer);
  };
  const swallow = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    cleanup();
  };
  const release = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(cleanup, CLICK_AFTER_RELEASE_MS);
  };

  window.addEventListener("click", swallow, true);
  window.addEventListener("pointerup", release, true);
  window.addEventListener("pointercancel", cleanup, true);
}
