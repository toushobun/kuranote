import { designTokens } from "theme/theme";

const { actionWidth, directionRatio, edgeIgnore, overStretch } =
  designTokens.motion.swipeActions;

/** 露出全部按钮时行向左移动的距离。 */
export function swipeOpenDistance(actionCount: number) {
  return actionWidth * actionCount;
}

/** 手势起点是否可以开始左滑：离屏幕左缘太近的留给系统返回手势。 */
export function canStartSwipe(startX: number) {
  return startX >= edgeIgnore;
}

/**
 * 手指移动超过阈值后判断这次手势是不是左滑。
 * 关着的行只认向左；已打开的行左右都算（往回拉）。斜着滑也算，竖着滑交给页面滚动。
 */
export function isSwipeIntent({
  dx,
  dy,
  open,
}: {
  dx: number;
  dy: number;
  open: boolean;
}) {
  if (!open && dx >= 0) return false;
  return Math.abs(dx) >= Math.abs(dy) * directionRatio;
}

/**
 * 根据手指拉到的位置算出行和按钮的样子：
 * - 没拉满时行跟手，按钮宽度 = 露出的部分；
 * - 拉满后行停住，按钮带阻力变宽（stretched 时按钮盖在行上面）。
 */
export function swipeLayout(pull: number, openDistance: number) {
  // 加 0 把 -0 变成 0。
  const offset = Math.min(0, pull) + 0;
  if (offset >= -openDistance) {
    return { actionsWidth: 0 - offset, rowOffset: offset, stretched: false };
  }
  return {
    actionsWidth: openDistance + (-openDistance - offset) * overStretch,
    rowOffset: -openDistance,
    stretched: true,
  };
}

/** 松手时：拉出超过一半就停在打开状态，否则收回。 */
export function shouldStayOpen(pull: number, openDistance: number) {
  return pull < -openDistance / 2;
}
