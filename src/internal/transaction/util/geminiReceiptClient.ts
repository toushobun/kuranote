import { receiptAiLimits } from "config/receiptAi";
import { receiptPaymentMethods } from "lib/receiptOcr/receiptPaymentMethod";

/** 交给 AI 的照片与分类；分类用序号代替 id，省 token。 */
export type ReceiptAiRequest = {
  image: string;
  mimeType: string;
  categoryNames: readonly string[];
};

/** AI 原样返回的内容（分类是序号，从 1 开始，0=没有合适的）。 */
export type ReceiptAiRawResult = {
  storeName: string | null;
  registrationNumber: string | null;
  date: string | null;
  time: string | null;
  total: number | null;
  items: {
    name: string;
    note: string;
    amount: number;
    quantity: number | null;
    category: number;
  }[];
  tax: number;
  paymentMethod: string | null;
  cardLastDigits: string | null;
};

export type ReceiptAiClient = {
  recognize(request: ReceiptAiRequest): Promise<ReceiptAiRawResult>;
};

const endpoint = "https://generativelanguage.googleapis.com/v1beta/models";

const nullableString = { type: "STRING", nullable: true };
const nullableInteger = { type: "INTEGER", nullable: true };

const responseSchema = {
  type: "OBJECT",
  properties: {
    storeName: nullableString,
    registrationNumber: nullableString,
    date: nullableString,
    time: nullableString,
    total: nullableInteger,
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          note: { type: "STRING" },
          amount: { type: "INTEGER" },
          quantity: nullableInteger,
          category: { type: "INTEGER" },
        },
        required: ["name", "note", "amount", "quantity", "category"],
      },
    },
    tax: { type: "INTEGER" },
    paymentMethod: {
      type: "STRING",
      nullable: true,
      enum: [...receiptPaymentMethods],
    },
    cardLastDigits: nullableString,
  },
  required: [
    "storeName",
    "registrationNumber",
    "date",
    "time",
    "total",
    "items",
    "tax",
    "paymentMethod",
    "cardLastDigits",
  ],
};

function buildPrompt(categoryNames: readonly string[]) {
  const categories = categoryNames
    .map((name, index) => `${index + 1}. ${name}`)
    .join("\n");
  return `这是一张日本小票的照片。请读出：
- storeName：店名（含分店名），registrationNumber：登録番号（T+13 位数字），没有为 null
- date：YYYY-MM-DD，time：HH:MM（24 小时制），没有为 null
- total：实付合计（日元整数）
- items：每件商品一条，按小票顺序。name 写小票上的原文；note 用简短中文写这是什么商品（不写厂家名、规格、数量，例：「希腊酸奶」「牛奶面包卷」「啤酒」）；amount 写这一行的金额（含数量，割引/値引并入上一件商品，变成负数的折扣行不要单独列）；quantity 写 2 以上的数量，否则 null
- category：从下面的分类里选最合适的序号，没有合适的写 0
- tax：外税（「外税」「外8%」「外10%」等）合计，税込小票写 0。items 金额加 tax 应等于 total
- paymentMethod：支付方式（${receiptPaymentMethods.join("/")}），看不出为 null
- cardLastDigits：卡号（会員番号、カード番号等，常印成「XXXX」遮住中间）的最后 4 位数字，没有为 null
不要输出完整卡号、会员号等其他信息。

分类：
${categories}`;
}

/** 调 Gemini（照片 + 分类 → 结构化 JSON）。没有密钥时返回 null。 */
export function createGeminiReceiptClient(
  apiKey: string | undefined,
  model: string,
  fetchImpl: typeof fetch = fetch,
): ReceiptAiClient | null {
  if (!apiKey) return null;
  return {
    async recognize({ image, mimeType, categoryNames }) {
      const response = await fetchImpl(
        `${endpoint}/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { inline_data: { mime_type: mimeType, data: image } },
                  { text: buildPrompt(categoryNames) },
                ],
              },
            ],
            generationConfig: {
              temperature: 0,
              responseMimeType: "application/json",
              responseSchema,
            },
          }),
          redirect: "error",
          signal: AbortSignal.timeout(receiptAiLimits.serverTimeoutMs),
        },
      );
      if (!response.ok) throw new Error(`gemini responded ${response.status}`);
      const body = (await response.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = body.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("");
      if (!text) throw new Error("gemini returned no content");
      return JSON.parse(text) as ReceiptAiRawResult;
    },
  };
}
