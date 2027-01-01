/**
 * 明细页还在加载（骨架）时点了「筛选」：先记下来，页面出来后自动打开筛选。
 * 超过有效期仍没有页面接手（离开了明细页等）就作废，避免下次进来时突然弹出。
 */
const pendingFilterOpenTtlMs = 15_000;

let pendingFilterOpenAt: number | null = null;

export function requestFilterOpenAfterLoad() {
  pendingFilterOpenAt = Date.now();
}

/** 有未过期的请求时返回 true，并清掉请求。 */
export function consumePendingFilterOpen() {
  const requestedAt = pendingFilterOpenAt;
  pendingFilterOpenAt = null;
  return (
    requestedAt !== null && Date.now() - requestedAt <= pendingFilterOpenTtlMs
  );
}
