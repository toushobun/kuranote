import { extractReceiptCardLastDigits } from "./receiptCardNumber";
import { matchReceiptChainMerchant } from "./receiptChainMerchant";
import {
  detectReceiptPaymentMethod,
  type ReceiptPaymentMethod,
} from "./receiptPaymentMethod";
import { translateReceiptItemName } from "./translateReceiptItemName";
import type { ReceiptOcrResult } from "./receiptOcrEngine";
import type { ReceiptAiRecognition } from "internal/transaction";

type MatchableMerchant = {
  id: string;
  name: string;
  icon_url?: string | null;
  searchTexts: readonly { kind: "formal" | "alias" | "note"; text: string }[];
};

/** 拍照识别结果里要填进记一笔的内容（#1420）。 */
export type ReceiptPhotoDraft = {
  merchantId: string | null;
  /** YYYY-MM-DD */
  date: string | null;
  /** HH:MM */
  time: string | null;
  /** 明细加起来对得上合计时逐条（商品名写进备注，2 个以上末尾写「×2」），否则只有一条合计。 */
  /** name=小票原文（猜分类用），label=写进备注的中文名，note=label 加数量。 */
  items: {
    amount: number;
    note?: string;
    name?: string;
    label?: string;
    quantity?: number;
    /** AI 从账本分类里选的分类（#1517）。 */
    categoryId?: string;
  }[];
  /** 外税多出的部分，记一条「税费」明细；没有为 0。 */
  tax: number;
  /** 小票上印的支付方式；没印为 null。 */
  paymentMethod: ReceiptPaymentMethod | null;
  /** 小票上印的卡号末尾 4 位；没印为 null。 */
  cardLastDigits: string | null;
};

// 店名与商家名比较时去掉空白、横线、中点等，全角半角统一。
const IGNORED = /[\s\-‐－―ー・･.,'’`]/g;

function normalizeName(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(IGNORED, "");
}

/**
 * 按小票上的店名找已有商家（正式名、别名），取匹配最长的那个；找不到返回 null。
 * 店名包含商家名（「肉のハナマサ 新宿店」⊃「ハナマサ」），
 * 或商家名包含店名里的一个词（「KOHYO超市」⊃「KOHYO」，3 个字以上）都算。
 */
export function matchReceiptMerchant(
  storeName: string | null,
  merchants: readonly MatchableMerchant[],
): string | null {
  if (!storeName) return null;
  const store = normalizeName(storeName);
  const words = storeName
    .split(/\s+/)
    .map(normalizeName)
    .filter((word) => word.length >= 3);
  let best: { id: string; length: number } | null = null;
  for (const merchant of merchants) {
    const names = [
      merchant.name,
      ...merchant.searchTexts
        .filter((text) => text.kind !== "note")
        .map((text) => text.text),
    ];
    for (const name of names) {
      const normalized = normalizeName(name);
      const length =
        normalized.length >= 2 && store.includes(normalized)
          ? normalized.length
          : Math.max(
              0,
              ...words
                .filter((word) => normalized.includes(word))
                .map((word) => word.length),
            );
      if (length > 0 && (!best || length > best.length))
        best = { id: merchant.id, length };
    }
  }
  return best?.id ?? null;
}

/** 认不出合计也认不出明细时返回 null（显示「识别失败」）。 */
export function buildReceiptPhotoDraft(
  result: Pick<ReceiptOcrResult, "fields" | "receiptItems"> &
    Partial<Pick<ReceiptOcrResult, "text">>,
  merchants: readonly MatchableMerchant[],
): ReceiptPhotoDraft | null {
  const { fields, receiptItems, text = "" } = result;
  const splitItems = receiptItems.matchesTotal && receiptItems.items.length > 0;
  if (!splitItems && fields.total === null) return null;
  return {
    // 店名对不上（logo 认不准、商家名写成中文或简称）时，再按全文里的连锁店名找。
    merchantId:
      matchReceiptMerchant(fields.storeName, merchants) ??
      matchReceiptChainMerchant(text, fields.registrationNumber, merchants),
    date: fields.date,
    time: fields.time,
    items: splitItems
      ? receiptItems.items.map((item) => {
          const label = translateReceiptItemName(item.name);
          const quantity = item.quantity ? { quantity: item.quantity } : {};
          // 认不出商品词时不写备注（分类仍按日文原名猜）。
          if (!label)
            return { amount: item.amount, name: item.name, ...quantity };
          return {
            amount: item.amount,
            name: item.name,
            label,
            ...quantity,
            note: receiptItemNote(label, item.quantity),
          };
        })
      : [{ amount: fields.total! }],
    tax: splitItems ? receiptItems.tax : 0,
    paymentMethod: detectReceiptPaymentMethod(text),
    cardLastDigits: extractReceiptCardLastDigits(text),
  };
}

/**
 * #1517：AI 识别结果换成拍照记账的草稿。明细加外税对得上合计（或没认出合计）才逐条，
 * 否则只记一条合计；AI 没写中文时再用词库翻译。
 */
export function buildReceiptPhotoDraftFromAi(
  result: ReceiptAiRecognition,
  merchants: readonly MatchableMerchant[],
): ReceiptPhotoDraft | null {
  const itemsTotal =
    result.items.reduce((sum, item) => sum + item.amount, 0) + result.tax;
  const splitItems =
    result.items.length > 0 &&
    (result.total === null || itemsTotal === result.total);
  if (!splitItems && result.total === null) return null;
  return {
    merchantId:
      matchReceiptMerchant(result.storeName, merchants) ??
      matchReceiptChainMerchant(
        result.storeName ?? "",
        result.registrationNumber,
        merchants,
      ),
    date: result.date,
    time: result.time,
    items: splitItems
      ? result.items.map((item) => {
          const label = item.note.trim() || translateReceiptItemName(item.name);
          const quantity = item.quantity ? { quantity: item.quantity } : {};
          const categoryId = item.categoryId
            ? { categoryId: item.categoryId }
            : {};
          if (!label)
            return {
              amount: item.amount,
              name: item.name,
              ...quantity,
              ...categoryId,
            };
          return {
            amount: item.amount,
            name: item.name,
            label,
            ...quantity,
            ...categoryId,
            note: receiptItemNote(label, item.quantity ?? undefined),
          };
        })
      : [{ amount: result.total! }],
    tax: splitItems ? result.tax : 0,
    paymentMethod: result.paymentMethod,
    cardLastDigits: result.cardLastDigits,
  };
}

/** 明细备注 = 中文商品名，2 个以上末尾写「×2」。 */
export function receiptItemNote(label: string, quantity?: number) {
  return quantity ? `${label} ×${quantity}` : label;
}

/** 去掉备注末尾的数量（「猪五花 ×2」→「猪五花」）。 */
export function stripReceiptItemQuantity(note: string) {
  return note.replace(/\s*[×xX]\s*\d+$/, "").trim();
}
