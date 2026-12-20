import { notFound } from "next/navigation";
import { z } from "zod";

import { createRequestContainer } from "internal/container";
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { NotFoundError } from "internal/shared/errors/appError";

async function createImportJobService() {
  const [{ currentLedger, userId }, dependencies] = await Promise.all([
    requireCurrentUserAndLedger(),
    createServerRequestDependencies(),
  ]);
  return {
    ledgerId: currentLedger.id,
    service: createRequestContainer(
      dependencies,
    ).dataImport.createImportJobService(currentLedger, userId),
  };
}

/** 数据导入导出入口页：当前账本正在后台导入的任务（#1242）。 */
export async function loadRunningImportJob() {
  const { service } = await createImportJobService();
  return service.getRunningJob();
}

/** 导入记录页：最近 30 天本人在当前账本的导入。 */
export async function loadImportJobHistory() {
  const { service } = await createImportJobService();
  return service.listJobs();
}

/** 导入进度页 SSR：不存在、不属于本人或不属于当前账本时显示 404。 */
export async function loadImportJobPage(jobId: string) {
  if (!z.string().uuid().safeParse(jobId).success) notFound();
  const { ledgerId, service } = await createImportJobService();
  try {
    return { job: await service.getJobView(jobId), ledgerId };
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
