import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ReceiptOcrResult } from "lib/receiptOcr/receiptOcrEngine";

import { ReceiptOcrLab } from "./ReceiptOcrLab";

vi.mock("lib/receiptOcr/receiptOcrEngine", () => ({
  recognizeReceipt: vi.fn(),
}));

const result: ReceiptOcrResult = {
  text: "業務スーパー\n合計 ¥8,388",
  fields: {
    total: 8388,
    date: "2026-02-23",
    time: "17:29",
    registrationNumber: null,
    storeName: "業務スーパー",
  },
  receiptItems: {
    items: [
      { name: "豚肉バラスライス", amount: 1342 },
      { name: "いよかん", amount: 431 },
    ],
    tax: 0,
    matchesTotal: false,
  },
  rotationDegrees: 88,
  previewUrl: "data:image/jpeg;base64,",
  durations: { prepareMs: 400, recognizeMs: 1500 },
};

function pickPhoto(container: HTMLElement) {
  const input = container.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement))
    throw new Error("file input not found");
  fireEvent.change(input, {
    target: { files: [new File(["x"], "receipt.jpg")] },
  });
}

describe("ReceiptOcrLab", () => {
  it("选照片后显示取出的字段与原文，认不出的字段显示「未认出」", async () => {
    const recognize = vi.fn().mockResolvedValue(result);
    const { container } = render(<ReceiptOcrLab recognize={recognize} />);
    pickPhoto(container);

    expect(await screen.findByText("¥8,388")).toBeInTheDocument();
    expect(screen.getByText("2026-02-23")).toBeInTheDocument();
    expect(screen.getByText("未认出")).toBeInTheDocument();
    expect(screen.getByText("豚肉バラスライス")).toBeInTheDocument();
    expect(screen.getByText("¥1,342")).toBeInTheDocument();
    expect(screen.getByText("明细与合计对不上")).toBeInTheDocument();
    expect(screen.getByText("准备 0.4 秒 · 识别 1.5 秒")).toBeInTheDocument();
    expect(screen.getByText(/合計 ¥8,388/)).toBeInTheDocument();
    expect(recognize).toHaveBeenCalledTimes(1);
  });

  it("识别出错时显示原因", async () => {
    const recognize = vi.fn().mockRejectedValue(new Error("模型下载失败"));
    const { container } = render(<ReceiptOcrLab recognize={recognize} />);
    pickPhoto(container);

    expect(
      await screen.findByText("识别失败：模型下载失败"),
    ).toBeInTheDocument();
  });
});
