import { normalizeReceiptItemText } from "lib/receiptOcr/receiptItemKeywordCategory";

/**
 * 拍照记账：用户改过的明细备注按小票上的商品原名记在这台手机上（按账本分开），
 * 下次识别到同一商品直接用改过的写法。空字符串表示用户把备注删了，下次也不写。
 */
const storageKeyPrefix = "kuranote:receipt-item-notes:";
const MAX_ENTRIES = 500;

type NoteMemory = Record<string, string>;

function read(ledgerId: string): NoteMemory {
  try {
    const raw = window.localStorage.getItem(storageKeyPrefix + ledgerId);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as NoteMemory) : {};
  } catch {
    return {};
  }
}

/** 记过的写法；没记过为 undefined。 */
export function readRememberedReceiptItemNote(ledgerId: string, name: string) {
  const memory = read(ledgerId);
  const key = normalizeReceiptItemText(name);
  return Object.hasOwn(memory, key) ? memory[key] : undefined;
}

export function rememberReceiptItemNotes(
  ledgerId: string,
  entries: readonly { name: string; note: string }[],
) {
  if (entries.length === 0) return;
  const memory = read(ledgerId);
  for (const { name, note } of entries) {
    const key = normalizeReceiptItemText(name);
    // 删掉再加，最近改的排在最后；超出上限时先丢最早的。
    delete memory[key];
    memory[key] = note;
  }
  const keys = Object.keys(memory);
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES)))
    delete memory[key];
  try {
    window.localStorage.setItem(
      storageKeyPrefix + ledgerId,
      JSON.stringify(memory),
    );
  } catch {
    // 无痕模式等无法写入时，只是下次不会带出改过的写法。
  }
}
