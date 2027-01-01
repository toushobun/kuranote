import { handleImportJobRunRequest } from "internal/dataImport/adapter/next/importJobRunRoute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// 后台导入每次最多执行 240 秒，余量留给收尾与接力请求（#1242）。
// 必须写字面量；与 internal/dataImport 的 importJobRunMaxDurationSeconds 一致（租约按它算）。
export const maxDuration = 300;

/** 浏览器开始导入或打开进度页时调用；到时间预算后由服务端自己接力。 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const { jobId } = await params;
  return handleImportJobRunRequest(request, jobId);
}
