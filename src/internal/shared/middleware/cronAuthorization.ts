import { createHash, timingSafeEqual } from "node:crypto";

/** Vercel Cron 共用鉴权；失败时禁止初始化 service_role 仓储。 */
export function authenticateCronRequest(
  request: Request,
  secret: string | undefined,
  logModule: string,
): Response | null {
  if (!secret) {
    console.error(`[${logModule}] CRON_SECRET is not configured`);
    return Response.json({ error: "Cron is not configured" }, { status: 503 });
  }
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const actual = createHash("sha256").update(authorization.slice(7)).digest();
  const expected = createHash("sha256").update(secret).digest();
  if (!timingSafeEqual(actual, expected)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

/**
 * Cron 路由共用流程：鉴权失败时不执行任务（也就不会初始化 service_role 仓储），
 * 成功时以 200 返回任务摘要；任务失败只记录错误名，返回不含内部细节的 500。
 */
export async function handleCronJob(
  request: Request,
  {
    failureLog,
    failureMessage,
    job,
    logModule,
    secret,
  }: {
    failureLog: string;
    failureMessage: string;
    job: () => Promise<unknown>;
    logModule: string;
    secret: string | undefined;
  },
): Promise<Response> {
  const rejection = authenticateCronRequest(request, secret, logModule);
  if (rejection) return rejection;
  try {
    return Response.json(await job(), { status: 200 });
  } catch (error) {
    console.error(`[${logModule}] ${failureLog}`, {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return Response.json({ error: failureMessage }, { status: 500 });
  }
}
