/**
 * 同时显示的底部提示条按出现顺序往上叠：新的在最下面，已经显示着的往上挤。
 * 每条提示条打开时登记自己的高度，位置 = 比它新的提示条高度之和（含间距）。
 */

/** 同时最多显示的条数；再弹出新的时，最早的一条提前收起。 */
export const feedbackStackMaxVisible = 3;
/** 上下两条提示条之间的间距。 */
export const feedbackStackGapPx = 8;

type FeedbackStackEntry = {
  height: number;
  id: number;
  requestClose: () => void;
};

export type FeedbackStack = ReturnType<typeof createFeedbackStack>;

export function createFeedbackStack() {
  let entries: readonly FeedbackStackEntry[] = [];
  let nextId = 0;
  const listeners = new Set<() => void>();

  function update(next: readonly FeedbackStackEntry[]) {
    entries = next;
    listeners.forEach((listener) => listener());
  }

  return {
    getSnapshot: () => entries,
    /** 这条提示条要往上让出的距离（px）；已经不在叠放里时为 null。 */
    offsetOf(id: number): number | null {
      const index = entries.findIndex((entry) => entry.id === id);
      if (index === -1) return null;
      return entries
        .slice(index + 1)
        .reduce((sum, entry) => sum + entry.height + feedbackStackGapPx, 0);
    },
    register(requestClose: () => void): number {
      nextId += 1;
      const id = nextId;
      const overflow = entries.slice(
        0,
        Math.max(0, entries.length + 1 - feedbackStackMaxVisible),
      );
      update([...entries, { height: 0, id, requestClose }]);
      overflow.forEach((entry) => entry.requestClose());
      return id;
    },
    setHeight(id: number, height: number) {
      const entry = entries.find((item) => item.id === id);
      if (!entry || entry.height === height) return;
      update(
        entries.map((item) => (item.id === id ? { ...item, height } : item)),
      );
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    unregister(id: number) {
      if (!entries.some((entry) => entry.id === id)) return;
      update(entries.filter((entry) => entry.id !== id));
    },
  };
}

/** 整个页面共用一个叠放：不同组件弹出的提示条也按先后往上挤。 */
export const feedbackStack = createFeedbackStack();
