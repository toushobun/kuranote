import { afterEach, describe, expect, it, vi } from "vitest";
import { recognizeReceiptWithAi } from "./receiptAiClient";

vi.mock("utils/imageCompression", () => ({
  compressImage: vi.fn().mockResolvedValue({
    blob: new Blob(["hello"], { type: "image/jpeg" }),
    width: 10,
    height: 20,
  }),
}));

const result = {
  storeName: null,
  registrationNumber: null,
  date: null,
  time: null,
  total: 100,
  items: [],
  tax: 0,
  paymentMethod: null,
};

afterEach(() => vi.unstubAllGlobals());

describe("recognizeReceiptWithAi", () => {
  it("压缩后的照片（base64）和分类发给服务端", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(result)));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      recognizeReceiptWithAi(new Blob(["x"]), "ledger-1", [
        { id: "a", name: "饮食›零食" },
      ]),
    ).resolves.toEqual(result);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/transactions/receipt-ai-recognitions");
    expect(JSON.parse(init.body)).toEqual({
      ledgerId: "ledger-1",
      image: "aGVsbG8=",
      mimeType: "image/jpeg",
      categories: [{ id: "a", name: "饮食›零食" }],
    });
  });

  it("没配置 AI（503）或返回格式不对时返回 null", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 503 })),
    );
    await expect(
      recognizeReceiptWithAi(new Blob(["x"]), "l", []),
    ).resolves.toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}")));
    await expect(
      recognizeReceiptWithAi(new Blob(["x"]), "l", []),
    ).resolves.toBeNull();
  });
});
