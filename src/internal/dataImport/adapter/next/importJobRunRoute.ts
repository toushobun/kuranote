import "server-only";

import { after } from "next/server";
import { z } from "zod";

import { importJobRunApiPath } from "config/paths";
import { importJobRunMaxDurationSeconds } from "internal/dataImport/schema";
import { createRequestContainer } from "internal/container";
import { getCurrentLedgerContext } from "internal/ledger/adapter/next/currentLedger";
import { isSameOriginRequest } from "internal/shared/middleware/sameOriginRequest";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";

/** 与 route 的 maxDuration 留出余量：到点后接力给下一次请求。 */
export const importJobRunBudgetMilliseconds =
  (importJobRunMaxDurationSeconds - 60) * 1000;

/**
 * 接力请求会转发浏览器的 Cookie。登录令牌剩余时间不足时不接力，避免在服务端
 * 刷新令牌导致浏览器手里的刷新令牌失效；等用户打开进度页时再继续。
 */
const relayTokenMarginMilliseconds =
  importJobRunBudgetMilliseconds + 5 * 60 * 1000;

const paramsSchema = z.object({
  jobId: z.string().uuid(),
  ledgerId: z.string().uuid(),
});

/**
 * 后台导入（#1242）的执行入口：立即返回 202，在响应之后（after）逐批执行到时间预算，
 * 还有剩余时向自身发起下一次请求接力。浏览器打开进度页时也会调用，接手中断的任务。
 */
export async function handleImportJobRunRequest(
  request: Request,
  jobId: string,
): Promise<Response> {
  if (!isSameOriginRequest(request)) return new Response(null, { status: 403 });
  const params = paramsSchema.safeParse({
    jobId,
    ledgerId: new URL(request.url).searchParams.get("ledgerId"),
  });
  if (!params.success) return new Response(null, { status: 400 });

  const context = await getCurrentLedgerContext().catch(() => null);
  const ledger = context?.ledgers.find(
    (entry) => entry.id === params.data.ledgerId,
  );
  if (!context || !ledger) return new Response(null, { status: 404 });

  const dependencies = await createServerRequestDependencies();
  const service = createRequestContainer(
    dependencies,
  ).dataImport.createImportJobService(ledger, context.userId);
  const deadline = Date.now() + importJobRunBudgetMilliseconds;
  const { data } = await dependencies.supabase.auth.getClaims();
  const expiresAt =
    typeof data?.claims.exp === "number" ? data.claims.exp * 1000 : 0;
  const cookie = request.headers.get("cookie");
  const origin = new URL(request.url).origin;

  after(async () => {
    try {
      const result = await service.runJob({
        deadline,
        jobId: params.data.jobId,
      });
      if (
        result.state === "remaining" &&
        cookie &&
        expiresAt - Date.now() > relayTokenMarginMilliseconds
      ) {
        await fetch(
          new URL(importJobRunApiPath(params.data.jobId, ledger.id), origin),
          { headers: { cookie, origin }, method: "POST" },
        );
      }
    } catch (error) {
      dependencies.logger.error("[dataImport] import job run failed", {
        errorName: error instanceof Error ? error.name : "unknown",
        jobId: params.data.jobId,
        ledgerId: ledger.id,
      });
    }
  });

  return new Response(null, { status: 202 });
}
