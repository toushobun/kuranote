import {
  canWriteTransaction,
  requireActiveLedgerMemberRole,
  type LedgerAccessService,
} from "internal/ledger";
import {
  AuthorizationError,
  ServiceUnavailableError,
  ValidationError,
} from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";
import {
  merchantEntryErrorMessages,
  transactionAccessErrorMessages,
  receiptAiErrorCodes,
  receiptAiErrorMessages,
  transactionErrorCodes,
} from "internal/transaction/errors";
import {
  receiptAiRecognitionInputSchema,
  receiptAiRecognitionSchema,
  type ReceiptAiRecognition,
} from "internal/transaction/schema";
import { requireTransactionUserId } from "internal/transaction/service/read/transactionReadAccess";
import type {
  ReceiptAiClient,
  ReceiptAiRawResult,
} from "internal/transaction/util/geminiReceiptClient";

export interface ReceiptAiService {
  recognize(input: {
    ledgerId: string;
    image: string;
    mimeType: string;
    categories: { id: string; name: string }[];
  }): Promise<ReceiptAiRecognition>;
}

type ReceiptAiServiceDependencies = {
  currentUserId: string | null;
  ledgerAccessService: LedgerAccessService;
  client: ReceiptAiClient | null;
  logger: Logger;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const REGISTRATION = /^T\d{13}$/;

/** 把 AI 返回的内容收拾成接口格式：序号换回分类 id，格式不对的字段丢掉。 */
export function normalizeReceiptAiResult(
  raw: ReceiptAiRawResult,
  categoryIds: readonly string[],
): ReceiptAiRecognition {
  const text = (value: unknown) =>
    typeof value === "string" && value.trim() ? value.trim() : null;
  const integer = (value: unknown) =>
    typeof value === "number" && Number.isInteger(value) ? value : null;
  const registration = text(raw.registrationNumber)?.replace(/[\s-]/g, "");
  return receiptAiRecognitionSchema.parse({
    storeName: text(raw.storeName),
    registrationNumber:
      registration && REGISTRATION.test(registration) ? registration : null,
    date: DATE.test(text(raw.date) ?? "") ? raw.date : null,
    time: TIME.test(text(raw.time) ?? "") ? raw.time : null,
    total: integer(raw.total),
    items: (Array.isArray(raw.items) ? raw.items : []).flatMap((item) => {
      const amount = integer(item?.amount);
      const name = text(item?.name);
      if (amount === null || !name) return [];
      const quantity = integer(item.quantity);
      const index = integer(item.category);
      return [
        {
          name,
          note: text(item.note) ?? "",
          amount,
          quantity: quantity && quantity >= 2 ? quantity : null,
          categoryId:
            index && index >= 1 ? (categoryIds[index - 1] ?? null) : null,
        },
      ];
    }),
    tax: Math.max(0, integer(raw.tax) ?? 0),
    paymentMethod: receiptAiRecognitionSchema.shape.paymentMethod.safeParse(
      raw.paymentMethod,
    ).success
      ? raw.paymentMethod
      : null,
    cardLastDigits: /^\d{4}$/.test(text(raw.cardLastDigits) ?? "")
      ? text(raw.cardLastDigits)
      : null,
  });
}

export function createReceiptAiService({
  currentUserId,
  ledgerAccessService,
  client,
  logger,
}: ReceiptAiServiceDependencies): ReceiptAiService {
  return {
    async recognize(input) {
      const userId = requireTransactionUserId(currentUserId);
      const parsed = receiptAiRecognitionInputSchema.safeParse(input);
      if (!parsed.success)
        throw new ValidationError(
          "validation_failed",
          merchantEntryErrorMessages.invalid,
        );
      const { ledgerId, image, mimeType, categories } = parsed.data;
      const role = await requireActiveLedgerMemberRole(ledgerAccessService, {
        ledgerId,
        userId,
      });
      if (!canWriteTransaction(role))
        throw new AuthorizationError(
          transactionErrorCodes.permissionDenied,
          transactionAccessErrorMessages.permissionDenied,
        );
      if (!client)
        throw new ServiceUnavailableError(
          receiptAiErrorCodes.unavailable,
          receiptAiErrorMessages.unavailable,
        );
      try {
        const raw = await client.recognize({
          image,
          mimeType,
          categoryNames: categories.map((category) => category.name),
        });
        return normalizeReceiptAiResult(
          raw,
          categories.map((category) => category.id),
        );
      } catch (error) {
        logger.error("[transaction] receipt ai recognition failed", {
          message: error instanceof Error ? error.message : String(error),
        });
        throw new ServiceUnavailableError(
          receiptAiErrorCodes.failed,
          receiptAiErrorMessages.failed,
        );
      }
    },
  };
}
