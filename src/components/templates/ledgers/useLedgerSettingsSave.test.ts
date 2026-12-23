import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useLedgerSettingsSave } from "./useLedgerSettingsSave";

const ledger = {
  baseCurrency: "JPY",
  currentUserRole: "owner" as const,
  id: "00000000-0000-4000-8000-000000000032",
  isCurrent: true,
  multiAccountPaymentEnabled: true,
  name: "家庭账本",
};

function submitted(action: ReturnType<typeof vi.fn>) {
  const data = action.mock.calls[0]?.[0] as FormData;
  return Object.fromEntries(data.entries());
}

describe("useLedgerSettingsSave", () => {
  it("提交全部账本字段，成功后以新值为准", async () => {
    const action = vi.fn(async () => ({ success: "ok" }));
    const { result } = renderHook(() =>
      useLedgerSettingsSave({ action, ledger }),
    );

    let saved = false;
    await act(async () => {
      saved = await result.current.save({ ledgerName: "新账本" });
    });

    expect(saved).toBe(true);
    expect(submitted(action)).toEqual({
      baseCurrency: "JPY",
      intent: "ledger",
      ledgerId: ledger.id,
      ledgerName: "新账本",
      multiAccountPaymentEnabled: "true",
      transactionItemSpecialStatusEnabled: "false",
    });
    expect(result.current.values.ledgerName).toBe("新账本");
  });

  it("失败时撤回原值", async () => {
    const action = vi.fn(async () => ({ error: "失败" }));
    const { result } = renderHook(() =>
      useLedgerSettingsSave({ action, ledger }),
    );

    let saved = true;
    await act(async () => {
      saved = await result.current.save(
        { multiAccountPaymentEnabled: false },
        "multiAccountPaymentEnabled",
      );
    });

    expect(saved).toBe(false);
    expect(result.current.values.multiAccountPaymentEnabled).toBe(true);
    expect(result.current.pendingField).toBeNull();
  });

  it("保存中先显示新值与处理中的字段，并忽略重复提交", async () => {
    let resolve: (value: { success: string }) => void = () => {};
    const action = vi.fn(
      () =>
        new Promise<{ success: string }>((done) => {
          resolve = done;
        }),
    );
    const { result } = renderHook(() =>
      useLedgerSettingsSave({ action, ledger }),
    );

    let first: Promise<boolean> = Promise.resolve(false);
    act(() => {
      first = result.current.save(
        { transactionItemSpecialStatusEnabled: true },
        "transactionItemSpecialStatusEnabled",
      );
    });

    expect(result.current.pendingField).toBe(
      "transactionItemSpecialStatusEnabled",
    );
    // 保存中先显示新值。
    expect(result.current.values.transactionItemSpecialStatusEnabled).toBe(
      true,
    );
    let second = true;
    await act(async () => {
      second = await result.current.save({ ledgerName: "x" });
    });
    expect(second).toBe(false);
    expect(action).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolve({ success: "ok" });
      await first;
    });
    expect(result.current.values.transactionItemSpecialStatusEnabled).toBe(
      true,
    );
  });
});
