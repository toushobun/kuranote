// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  AuthorizationError,
  ServiceUnavailableError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { ReceiptAiClient } from "internal/transaction/util/geminiReceiptClient";
import { createReceiptAiService } from "./receiptAiService";

const ledgerId = "00000000-0000-4000-8000-000000000001";
const input = {
  ledgerId,
  image: "aGVsbG8=",
  mimeType: "image/jpeg",
  categories: [
    { id: "snack", name: "饮食›零食" },
    { id: "groceries", name: "饮食›做饭食材/调料" },
  ],
};
const raw = {
  storeName: "ライフ 森ノ宮店",
  registrationNumber: "T 9010001060208",
  date: "2026-12-29",
  time: "21:05",
  total: 1877,
  items: [
    {
      name: "明治ブルガリアフローズン",
      note: "冷冻酸奶",
      amount: 198,
      quantity: 2,
      category: 1,
    },
    { name: "トマト", note: "番茄", amount: 298, quantity: 1, category: 2 },
    { name: "?", note: "", amount: 100, quantity: null, category: 9 },
    { name: "", note: "x", amount: 5, quantity: null, category: 1 },
  ],
  tax: 139,
  paymentMethod: "bitcoin",
  cardLastDigits: "X6337",
};

function setup({
  role = "owner",
  client = { recognize: vi.fn().mockResolvedValue(raw) },
}: { role?: string; client?: ReceiptAiClient | null } = {}) {
  const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() };
  return {
    client,
    service: createReceiptAiService({
      currentUserId: "user",
      ledgerAccessService: {
        getActiveMemberRole: vi.fn().mockResolvedValue(role),
      } as never,
      client,
      logger: logger as never,
    }),
  };
}

describe("receiptAiService", () => {
  it("分类序号换回 id，格式不对的字段丢掉", async () => {
    const { service, client } = setup();
    const result = await service.recognize(input);
    expect(client!.recognize).toHaveBeenCalledWith({
      image: "aGVsbG8=",
      mimeType: "image/jpeg",
      categoryNames: ["饮食›零食", "饮食›做饭食材/调料"],
    });
    expect(result).toEqual({
      storeName: "ライフ 森ノ宮店",
      registrationNumber: "T9010001060208",
      date: "2026-12-29",
      time: "21:05",
      total: 1877,
      items: [
        {
          name: "明治ブルガリアフローズン",
          note: "冷冻酸奶",
          amount: 198,
          quantity: 2,
          categoryId: "snack",
        },
        {
          name: "トマト",
          note: "番茄",
          amount: 298,
          quantity: null,
          categoryId: "groceries",
        },
        {
          name: "?",
          note: "",
          amount: 100,
          quantity: null,
          categoryId: null,
        },
      ],
      tax: 139,
      paymentMethod: null,
      cardLastDigits: null,
    });
  });

  it("卡号末尾是 4 位数字时保留", async () => {
    const { service } = setup({
      client: {
        recognize: vi
          .fn()
          .mockResolvedValue({ ...raw, cardLastDigits: "6337" }),
      },
    });
    await expect(service.recognize(input)).resolves.toMatchObject({
      cardLastDigits: "6337",
    });
  });

  it("只有能记账的成员能用", async () => {
    await expect(
      setup({ role: "viewer" }).service.recognize(input),
    ).rejects.toBeInstanceOf(AuthorizationError);
  });

  it("参数不对时报校验错误", async () => {
    await expect(
      setup().service.recognize({ ...input, image: "not base64!" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("没配置密钥或 AI 出错时返回 503（网页退回本地识别）", async () => {
    await expect(
      setup({ client: null }).service.recognize(input),
    ).rejects.toBeInstanceOf(ServiceUnavailableError);
    await expect(
      setup({
        client: { recognize: vi.fn().mockRejectedValue(new Error("boom")) },
      }).service.recognize(input),
    ).rejects.toBeInstanceOf(ServiceUnavailableError);
  });
});
