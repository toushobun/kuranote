import type { ReceiptPaymentMethod } from "lib/receiptOcr/receiptPaymentMethod";
import {
  readLedgerLocalMemory,
  writeLedgerLocalMemory,
} from "utils/ledgerLocalMemory";

/**
 * 拍照记账：小票上的支付方式（QUICPay、现金等）上次保存时用的付款账户，
 * 记在这台手机上（按账本分开），下次同一种支付方式直接带出（用户 2026-12-28 定）。
 */
const storageKeyPrefix = "kuranote:receipt-payment-accounts:";

export function readRememberedReceiptPaymentAccount(
  ledgerId: string,
  method: ReceiptPaymentMethod,
): string | undefined {
  return readLedgerLocalMemory(storageKeyPrefix, ledgerId)[method];
}

export function rememberReceiptPaymentAccount(
  ledgerId: string,
  method: ReceiptPaymentMethod,
  accountId: string,
) {
  const memory = readLedgerLocalMemory(storageKeyPrefix, ledgerId);
  if (memory[method] === accountId) return;
  writeLedgerLocalMemory(storageKeyPrefix, ledgerId, {
    ...memory,
    [method]: accountId,
  });
}
