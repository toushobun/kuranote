import type { z } from "@hono/zod-openapi";

import type { RequestContainer } from "internal/container";
import { requireAuthenticatedUserId } from "internal/shared/auth/authContext";
import type { ControllerContext } from "internal/shared/http/controllerContext";
import { revalidateTransactionMutation } from "internal/transaction/adapter/next/revalidate";
import {
  createTransactionHeadersSchema,
  createTransactionRequestSchema,
  transactionIdParamsSchema,
  transactionLedgerQuerySchema,
  updateTransactionRequestSchema,
} from "internal/transaction/schema";

type CreateTransactionRequest = z.infer<typeof createTransactionRequestSchema>;
type CreateTransactionHeaders = z.infer<typeof createTransactionHeadersSchema>;
type UpdateTransactionRequest = z.infer<typeof updateTransactionRequestSchema>;
type TransactionIdParams = z.infer<typeof transactionIdParamsSchema>;
type TransactionLedgerQuery = z.infer<typeof transactionLedgerQuerySchema>;

export const createTransactionHandler = async (
  c: ControllerContext<{
    header: CreateTransactionHeaders;
    json: CreateTransactionRequest;
  }>,
) => {
  requireAuthenticatedUserId(c.get("requestDependencies").auth);
  const input = c.req.valid("json");
  const idempotencyKey = c.req.valid("header")["idempotency-key"];
  const transaction = c.get("container").transaction;
  // 带 Idempotency-Key 时请求头已随 Supabase Client 传给数据库登记；已记过就直接返回原记录。
  const findApplied = () =>
    idempotencyKey
      ? transaction.clientRequestService.findAppliedRecordId(idempotencyKey)
      : Promise.resolve(null);
  const appliedRecordId = await findApplied();
  if (appliedRecordId) {
    return c.json(
      { ok: true as const, transactionRecordId: appliedRecordId },
      200,
    );
  }

  let transactionRecordId: string | void;
  try {
    transactionRecordId = await createTransaction(transaction.service, input);
  } catch (error) {
    // 同一个 Key 的两次请求同时到达时，后到的一次会被数据库拒绝。
    const recordId = await findApplied();
    if (!recordId) throw error;
    return c.json({ ok: true as const, transactionRecordId: recordId }, 200);
  }
  revalidateTransactionMutation();
  return c.json(
    { ok: true as const, transactionRecordId: transactionRecordId ?? null },
    201,
  );
};

function createTransaction(
  service: RequestContainer["transaction"]["service"],
  input: CreateTransactionRequest,
) {
  if (input.type === "transfer") {
    return service.createTransfer({
      accountId: input.accountId,
      ledgerId: input.ledgerId,
      note: input.note,
      transactionAt: input.transactionAt,
      transferAmount: input.transferAmount,
      transferTargetAmount: input.transferTargetAmount ?? null,
      transferTargetAccountId: input.transferTargetAccountId,
    });
  }
  // JSON API 仍是单账户；payments 的多账户解析只在表单入口实现（设计文档 3.10 实现注记）。
  const { accountId, ...transaction } = input;
  return service.createNormal({
    ...transaction,
    payments: [{ accountId, amount: null }],
  });
}

export const updateTransactionHandler = async (
  c: ControllerContext<{
    json: UpdateTransactionRequest;
    param: TransactionIdParams;
  }>,
) => {
  const auth = c.get("requestDependencies").auth;
  const userId = requireAuthenticatedUserId(auth);
  const input = c.req.valid("json");
  const transactionRecordId = c.req.valid("param").transactionRecordId;
  const container = c.get("container");
  const service = container.transaction.service;
  if (input.type === "transfer") {
    await service.updateTransfer({
      accountId: input.accountId,
      ledgerId: input.ledgerId,
      note: input.note,
      transactionAt: input.transactionAt,
      transactionRecordId,
      transferAmount: input.transferAmount,
      transferTargetAmount: input.transferTargetAmount ?? null,
      transferTargetAccountId: input.transferTargetAccountId,
    });
  } else {
    const currentLedger =
      await container.ledger.currentLedgerService.getAccessibleLedger({
        ledgerId: input.ledgerId,
        userId,
      });
    const { accountId, ...transaction } = input;
    await container.transaction.linkedTransactionEditService.updateNormal(
      currentLedger,
      {
        ...transaction,
        payments: [{ accountId, amount: null }],
        transactionRecordId,
      },
    );
  }
  revalidateTransactionMutation();
  return c.json({ ok: true as const }, 200);
};

export const voidTransactionHandler = async (
  c: ControllerContext<{
    param: TransactionIdParams;
    query: TransactionLedgerQuery;
  }>,
) => {
  const auth = c.get("requestDependencies").auth;
  const userId = requireAuthenticatedUserId(auth);
  const input = { ...c.req.valid("param"), ...c.req.valid("query") };
  const container = c.get("container");
  const currentLedger =
    await container.ledger.currentLedgerService.getAccessibleLedger({
      ledgerId: input.ledgerId,
      userId,
    });
  await container.transaction.linkedTransactionEditService.void(
    currentLedger,
    input,
  );
  revalidateTransactionMutation();
  return c.json({ ok: true as const }, 200);
};
