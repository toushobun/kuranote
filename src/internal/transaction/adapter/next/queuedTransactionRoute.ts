import "server-only";

import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { createRequestDependencies } from "internal/shared/context/requestDependencies";
import { isSameOriginRequest } from "internal/shared/middleware/sameOriginRequest";
import {
  queuedTransactionSubmissionSchema,
  type QueuedTransactionOperation,
  type QueuedTransactionResult,
} from "internal/transaction/adapter/next/queuedTransactionOperation";
import { revalidateTransactionMutation } from "internal/transaction/adapter/next/revalidate";
import {
  performCreateTransaction,
  performSaveEditTransaction,
  performUpdateBalanceAdjustment,
  performVoidTransaction,
  type LoadTransactionWriteContext,
  type TransactionWriteOutcome,
} from "internal/transaction/adapter/next/transactionWrites";
import { queuedTransactionErrorMessages } from "internal/transaction/errors";

const performers: Record<
  QueuedTransactionOperation,
  (
    formData: FormData,
    loadContext: LoadTransactionWriteContext,
  ) => Promise<TransactionWriteOutcome<string | null>>
> = {
  create: performCreateTransaction,
  saveEdit: performSaveEditTransaction,
  updateBalanceAdjustment: performUpdateBalanceAdjustment,
  void: performVoidTransaction,
};

function applied(transactionRecordId: string | null): QueuedTransactionResult {
  revalidateTransactionMutation();
  return { status: "applied", transactionRecordId };
}

/**
 * 记账后台上传（#1270）的接口。用普通 fetch 而不用 Server Action：
 * Server Action 进行中会挡住页面跳转，上传慢时保存后的跳转也会跟着等。
 */
export async function handleQueuedTransactionRequest(
  request: Request,
): Promise<Response> {
  if (!isSameOriginRequest(request)) return new Response(null, { status: 403 });
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  return Response.json(await submitQueuedTransactionOperation(input));
}

/**
 * 执行手机本地队列里的一次保存，不跳转、只返回结果。
 * 请求 ID 随请求头写入数据库，同一次保存重发时先查登记，已写入就直接算成功。
 */
export async function submitQueuedTransactionOperation(
  input: unknown,
): Promise<QueuedTransactionResult> {
  const parsed = queuedTransactionSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: queuedTransactionErrorMessages.inputInvalid,
      status: "rejected",
    };
  }
  const { fields, ledgerId, operation, requestId } = parsed.data;
  const { currentLedger } = await requireCurrentUserAndLedger();
  if (currentLedger.id !== ledgerId) {
    return {
      error: queuedTransactionErrorMessages.ledgerChanged,
      status: "rejected",
    };
  }

  const transaction = createRequestContainer(
    await createRequestDependencies({ clientRequestId: requestId }),
  ).transaction;
  const findApplied = async () => {
    try {
      return {
        recordId:
          await transaction.clientRequestService.findAppliedRecordId(requestId),
      };
    } catch (error) {
      return { error };
    }
  };

  const before = await findApplied();
  if ("error" in before) {
    return {
      error: queuedTransactionErrorMessages.lookupFailed,
      status: "retry",
    };
  }
  if (before.recordId) return applied(before.recordId);

  const formData = new FormData();
  for (const [name, value] of fields) formData.append(name, value);
  const outcome = await performers[operation](formData, async () => ({
    currentLedger,
    transaction,
  }));
  if (outcome.ok) return applied(outcome.transactionRecordId);

  // 同一请求并发重发时，另一次可能已经写入；再确认一次，避免把成功的保存报成失败。
  const after = await findApplied();
  if (!("error" in after) && after.recordId) return applied(after.recordId);

  const error =
    outcome.state.error ?? queuedTransactionErrorMessages.lookupFailed;
  return outcome.retryable || "error" in after
    ? { error, status: "retry" }
    : { error, status: "rejected" };
}
