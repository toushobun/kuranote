import type {
  ImportJobSource,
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

/** 随手记导入前准备合并的商家（#1238）；成功返回空对象。 */
export type PrepareImportMerchantMergesAction = (
  merges: ImportMerchantMerge[],
) => Promise<ActionState>;
