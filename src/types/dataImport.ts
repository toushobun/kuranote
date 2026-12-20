import type {
  ImportJobFailedRow,
  ImportJobSource,
  ImportJobUndoSummary,
  ImportJobView,
  ImportMerchantMerge,
  ImportValidationResult,
} from "internal/dataImport";
import type { ActionState } from "types/actions";

export type DataImportActionState = ActionState & {
  result?: ImportValidationResult;
};

/** 后台导入（#1242）：建任务后浏览器把导入内容上传到 `folder`。 */
export type CreateImportJobAction = (input: {
  fileName: string;
  photoChunkCount: number;
  source: ImportJobSource;
}) => Promise<ActionState & { folder?: string; jobId?: string }>;

/** 上传完成后开始导入；成功返回空对象。 */
export type StartImportJobAction = (jobId: string) => Promise<ActionState>;

export type StopImportJobAction = (jobId: string) => Promise<ActionState>;

export type LoadImportJobAction = (
  jobId: string,
) => Promise<ActionState & { job?: ImportJobView }>;

/** 「重试失败的 N 笔」；成功返回空对象，之后由执行入口继续导入。 */
export type RetryImportJobAction = (jobId: string) => Promise<ActionState>;

/** 「下载失败的行」：失败的单元与原因，由浏览器生成 Excel。 */
export type LoadImportJobFailedRowsAction = (
  jobId: string,
) => Promise<ActionState & { fileName?: string; rows?: ImportJobFailedRow[] }>;

/** 随手记导入前准备合并的商家（#1238）；成功返回空对象。 */
export type PrepareImportMerchantMergesAction = (
  merges: ImportMerchantMerge[],
) => Promise<ActionState>;

/** 「撤回这次导入」确认弹窗的内容。 */
export type LoadImportJobUndoSummaryAction = (
  jobId: string,
) => Promise<ActionState & { summary?: ImportJobUndoSummary }>;

/** 「撤回这次导入」；成功返回空对象。 */
export type UndoImportJobAction = (jobId: string) => Promise<ActionState>;
