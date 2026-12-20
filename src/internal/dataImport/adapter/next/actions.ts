"use server";

import { revalidatePath } from "next/cache";

import { ledgerSettingsHref, routePaths } from "config/paths";
import { createRequestContainer } from "internal/container";
import { importJobSources } from "internal/dataImport/entity/importJob";
import {
  dataImportErrorCodes,
  dataImportErrorMessages,
  importJobMessages,
} from "internal/dataImport/errors";
import { importJobMaxPhotoChunks } from "internal/dataImport/schema";

/** 撤回在一次请求里最多删多久（页面 maxDuration 为 300 秒）。 */
const importJobUndoBudgetMilliseconds = 240_000;
import { requireCurrentUserAndLedger } from "internal/ledger/adapter/next/currentLedger";
import { createErrorState } from "internal/shared/adapter/next/actionState";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import { AppError } from "internal/shared/errors/appError";
import type { ActionState } from "types/actions";
import type {
  CreateImportJobAction,
  LoadImportJobAction,
  LoadImportJobFailedRowsAction,
  LoadImportJobUndoSummaryAction,
  PrepareImportMerchantMergesAction,
  RetryImportJobAction,
  StartImportJobAction,
  StopImportJobAction,
  UndoImportJobAction,
} from "types/dataImport";
import { z } from "zod";

import { merchantNameMaxLength } from "config/merchantLimits";

const importJobIdSchema = z.string().uuid();

const createImportJobSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  photoChunkCount: z.number().int().min(0).max(importJobMaxPhotoChunks),
  source: z.enum(importJobSources),
});

function logUnexpected(operation: string, error: unknown, ledgerId: string) {
  console.error(`[dataImport] ${operation} failed unexpectedly`, {
    errorName: error instanceof Error ? error.name : "unknown",
    ledgerId,
  });
}

async function withImportJobService<T extends object>(
  operation: string,
  fallbackMessage: string,
  run: (
    service: ReturnType<
      ReturnType<
        typeof createRequestContainer
      >["dataImport"]["createImportJobService"]
    >,
    ledgerId: string,
  ) => Promise<T>,
): Promise<T | ActionState> {
  const { currentLedger, userId } = await requireCurrentUserAndLedger();
  try {
    const dependencies = await createServerRequestDependencies();
    const service = createRequestContainer(
      dependencies,
    ).dataImport.createImportJobService(currentLedger, userId);
    return await run(service, currentLedger.id);
  } catch (error) {
    if (error instanceof AppError) return createErrorState(error.message);
    logUnexpected(operation, error, currentLedger.id);
    return createErrorState(fallbackMessage);
  }
}

/** 后台导入（#1242）第 1 步：建任务，浏览器随后把导入内容上传到返回的目录。 */
export const createImportJob: CreateImportJobAction =
  async function createImportJob(input) {
    const parsed = createImportJobSchema.safeParse(input);
    if (!parsed.success) return createErrorState(importJobMessages.startFailed);
    return withImportJobService(
      "create import job",
      importJobMessages.startFailed,
      async (
        service,
      ): Promise<ActionState & { folder?: string; jobId?: string }> =>
        service.createJob(parsed.data),
    );
  };

/** 第 2 步：上传完成后校验导入内容，任务进入「导入中」。执行由 run 路由触发。 */
export const startImportJob: StartImportJobAction =
  async function startImportJob(jobId) {
    const parsed = importJobIdSchema.safeParse(jobId);
    if (!parsed.success) return createErrorState(importJobMessages.notFound);
    const state = await withImportJobService(
      "start import job",
      importJobMessages.startFailed,
      async (service): Promise<ActionState> => {
        await service.startJob(parsed.data);
        return {};
      },
    );
    if (!("error" in state)) revalidatePath(routePaths.settingsData);
    return state;
  };

export const stopImportJob: StopImportJobAction = async function stopImportJob(
  jobId,
) {
  const parsed = importJobIdSchema.safeParse(jobId);
  if (!parsed.success) return createErrorState(importJobMessages.notFound);
  const state = await withImportJobService(
    "stop import job",
    importJobMessages.stopFailed,
    async (service): Promise<ActionState> => {
      await service.stopJob(parsed.data);
      return {};
    },
  );
  revalidatePath(routePaths.settingsData);
  return state;
};

/** 「重试失败的 N 笔」：失败的部分改回待执行，执行由 run 路由触发。 */
export const retryImportJob: RetryImportJobAction =
  async function retryImportJob(jobId) {
    const parsed = importJobIdSchema.safeParse(jobId);
    if (!parsed.success) return createErrorState(importJobMessages.notFound);
    const state = await withImportJobService(
      "retry import job",
      importJobMessages.retryFailed,
      async (service): Promise<ActionState> => {
        await service.retryFailed(parsed.data);
        return {};
      },
    );
    if (!("error" in state)) revalidatePath(routePaths.settingsData);
    return state;
  };

/** 「下载失败的行」。 */
export const loadImportJobFailedRows: LoadImportJobFailedRowsAction =
  async function loadImportJobFailedRows(jobId) {
    const parsed = importJobIdSchema.safeParse(jobId);
    if (!parsed.success) return createErrorState(importJobMessages.notFound);
    return withImportJobService(
      "load import job failed rows",
      importJobMessages.failedRowsFailed,
      (service) => service.getFailedRows(parsed.data),
    );
  };

/** 「撤回这次导入」确认弹窗的内容。 */
export const loadImportJobUndoSummary: LoadImportJobUndoSummaryAction =
  async function loadImportJobUndoSummary(jobId) {
    const parsed = importJobIdSchema.safeParse(jobId);
    if (!parsed.success) return createErrorState(importJobMessages.notFound);
    return withImportJobService(
      "load import job undo summary",
      importJobMessages.undoFailed,
      async (service) => ({
        summary: await service.getUndoSummary(parsed.data),
      }),
    );
  };

/** 「撤回这次导入」：在页面的执行时间内分批删完，余额随之恢复。 */
export const undoImportJob: UndoImportJobAction = async function undoImportJob(
  jobId,
) {
  const parsed = importJobIdSchema.safeParse(jobId);
  if (!parsed.success) return createErrorState(importJobMessages.notFound);
  const state = await withImportJobService(
    "undo import job",
    importJobMessages.undoFailed,
    async (service): Promise<ActionState> => {
      const { remaining } = await service.undoJob({
        deadline: Date.now() + importJobUndoBudgetMilliseconds,
        jobId: parsed.data,
      });
      return remaining > 0
        ? createErrorState(importJobMessages.undoFailed)
        : {};
    },
  );
  // 部分删除也要让记录、账户余额与导入记录刷新。
  [
    routePaths.accounts,
    routePaths.transactions,
    routePaths.settingsData,
    routePaths.settingsDataImportJobs,
  ].forEach((path) => revalidatePath(path));
  return state;
};

/** 进度页轮询用。 */
export const loadImportJob: LoadImportJobAction = async function loadImportJob(
  jobId,
) {
  const parsed = importJobIdSchema.safeParse(jobId);
  if (!parsed.success) return createErrorState(importJobMessages.notFound);
  return withImportJobService(
    "load import job",
    importJobMessages.loadFailed,
    async (service, ledgerId) => {
      const job = await service.getJobView(parsed.data);
      if (job.status !== "running" && job.createdPlaceholderCount > 0) {
        // 新建的待邀请成员要出现在成员管理、账户持有人候选与下一次导入的候选里。
        [
          ledgerSettingsHref(ledgerId),
          routePaths.accounts,
          routePaths.settingsDataImport,
        ].forEach((path) => revalidatePath(path));
      }
      return { job };
    },
  );
};

const merchantMergeNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(merchantNameMaxLength);
const merchantMergesSchema = z
  .array(
    z.object({
      aliases: z.array(merchantMergeNameSchema).min(1).max(100),
      name: merchantMergeNameSchema,
    }),
  )
  .max(1000);

/**
 * 随手记导入开始前：把用户勾选合并的写法相近商家准备好（#1238）。
 * 之后导入的记录用合并后的名称，自然落到这个商家。
 */
export const prepareImportMerchantMerges: PrepareImportMerchantMergesAction =
  async function prepareImportMerchantMerges(merges) {
    const { currentLedger } = await requireCurrentUserAndLedger();
    const parsed = merchantMergesSchema.safeParse(merges);
    if (!parsed.success) {
      return createErrorState(
        dataImportErrorMessages[dataImportErrorCodes.validationFailed],
      );
    }
    try {
      const dependencies = await createServerRequestDependencies();
      await createRequestContainer(dependencies)
        .dataImport.createExecutionService(currentLedger)
        .prepareMerchantMerges({
          ledgerId: currentLedger.id,
          merges: parsed.data,
        });
      return {};
    } catch (error) {
      if (error instanceof AppError) return createErrorState(error.message);
      console.error(
        "[dataImport] prepare merchant merges failed unexpectedly",
        {
          errorName: error instanceof Error ? error.name : "unknown",
          ledgerId: currentLedger.id,
        },
      );
      return createErrorState(
        dataImportErrorMessages[dataImportErrorCodes.executionFailed],
      );
    }
  };
