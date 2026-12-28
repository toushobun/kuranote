/**
 * 拍照记账记在这台手机上的小字典（按账本分开存 localStorage）。
 * 读写失败（无痕模式、数据坏了）时当没记过，不影响记账。
 */
export function readLedgerLocalMemory(
  prefix: string,
  ledgerId: string,
): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(prefix + ledgerId);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

export function writeLedgerLocalMemory(
  prefix: string,
  ledgerId: string,
  memory: Record<string, string>,
) {
  try {
    window.localStorage.setItem(prefix + ledgerId, JSON.stringify(memory));
  } catch {
    // 写不进去时只是下次不会自动带出。
  }
}
