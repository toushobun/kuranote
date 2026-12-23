"use client";

import { type ChangeEvent, useCallback, useState } from "react";

import {
  type ReceiptOcrResult,
  recognizeReceipt,
} from "lib/receiptOcr/receiptOcrEngine";

export type ReceiptOcrLabState =
  | { status: "idle" }
  | { status: "recognizing" }
  | { status: "done"; result: ReceiptOcrResult }
  | { status: "failed"; reason: string };

export function useReceiptOcrLab(
  recognize: typeof recognizeReceipt = recognizeReceipt,
) {
  const [state, setState] = useState<ReceiptOcrLabState>({ status: "idle" });

  const handleFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      // 清空后同一张照片可以再选一次。
      event.target.value = "";
      if (!file) return;
      setState({ status: "recognizing" });
      try {
        setState({ status: "done", result: await recognize(file) });
      } catch (error) {
        setState({
          status: "failed",
          reason: error instanceof Error ? error.message : String(error),
        });
      }
    },
    [recognize],
  );

  return { state, handleFileChange };
}
