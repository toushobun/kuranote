// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createGeminiReceiptClient } from "./geminiReceiptClient";

describe("geminiReceiptClient", () => {
  it("没有密钥时不创建", () => {
    expect(createGeminiReceiptClient(undefined, "m")).toBeNull();
  });

  it("照片和编号后的分类发给 Gemini，取回 JSON", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"items":[]}' }] } }],
        }),
      ),
    );
    const client = createGeminiReceiptClient("key", "gemini-x", fetchImpl)!;
    await expect(
      client.recognize({
        image: "aGVsbG8=",
        mimeType: "image/jpeg",
        categoryNames: ["饮食›零食"],
      }),
    ).resolves.toEqual({ items: [] });
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-x:generateContent",
    );
    expect(init.headers["x-goog-api-key"]).toBe("key");
    const body = JSON.parse(init.body);
    expect(body.contents[0].parts[0].inline_data).toEqual({
      mime_type: "image/jpeg",
      data: "aGVsbG8=",
    });
    expect(body.contents[0].parts[1].text).toContain("1. 饮食›零食");
    expect(body.generationConfig.responseMimeType).toBe("application/json");
  });

  it("Gemini 出错时抛错", async () => {
    const client = createGeminiReceiptClient(
      "key",
      "m",
      vi.fn().mockResolvedValue(new Response("", { status: 429 })),
    )!;
    await expect(
      client.recognize({
        image: "a",
        mimeType: "image/jpeg",
        categoryNames: [],
      }),
    ).rejects.toThrow("429");
  });
});
