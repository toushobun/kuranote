"use client";

import { useRef, useState } from "react";

import type {
  LedgerSettingsActionState,
  LedgerSettingsView,
} from "types/ledgers";

export type LedgerSettingsSaveAction = (
  data: FormData,
) => Promise<LedgerSettingsActionState | void>;

export type LedgerSettingsValues = {
  baseCurrency: string;
  ledgerName: string;
  multiAccountPaymentEnabled: boolean;
  transactionItemSpecialStatusEnabled: boolean;
};

type PendingField = keyof LedgerSettingsValues;

function toValues(ledger: LedgerSettingsView["ledger"]): LedgerSettingsValues {
  return {
    baseCurrency: ledger.baseCurrency,
    ledgerName: ledger.name,
    multiAccountPaymentEnabled: ledger.multiAccountPaymentEnabled ?? false,
    transactionItemSpecialStatusEnabled:
      ledger.transactionItemSpecialStatusEnabled ?? false,
  };
}

export function buildLedgerSettingsFormData(
  ledgerId: string,
  values: LedgerSettingsValues,
) {
  const data = new FormData();
  data.set("intent", "ledger");
  data.set("ledgerId", ledgerId);
  data.set("ledgerName", values.ledgerName);
  data.set("baseCurrency", values.baseCurrency);
  data.set(
    "transactionItemSpecialStatusEnabled",
    String(values.transactionItemSpecialStatusEnabled),
  );
  data.set(
    "multiAccountPaymentEnabled",
    String(values.multiAccountPaymentEnabled),
  );
  return data;
}

/**
 * 账本设置即时保存：每次改动都带上全部账本字段提交（Server Action 按整组校验）。
 * 保存中锁定，成功后以提交值为准；失败保持原值，失败原因由页面的错误反馈显示。
 */
export function useLedgerSettingsSave({
  action,
  ledger,
}: {
  action: LedgerSettingsSaveAction;
  ledger: LedgerSettingsView["ledger"];
}) {
  const [values, setValues] = useState(() => toValues(ledger));
  const [pendingField, setPendingField] = useState<PendingField | null>(null);
  const savingRef = useRef(false);

  async function save(
    patch: Partial<LedgerSettingsValues>,
    field: PendingField | null = null,
  ) {
    if (savingRef.current) return false;
    savingRef.current = true;
    setPendingField(field);
    const next = { ...values, ...patch };

    try {
      const result = await action(buildLedgerSettingsFormData(ledger.id, next));
      const saved = Boolean(result?.success);
      if (saved) setValues(next);
      return saved;
    } finally {
      savingRef.current = false;
      setPendingField(null);
    }
  }

  return { pendingField, save, values };
}
