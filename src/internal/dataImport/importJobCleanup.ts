import "server-only";

import { createImportJobCleanupRepository } from "internal/dataImport/repository/importJobCleanupRepository";
import { runImportJobCleanup } from "internal/dataImport/service/importJobCleanupService";

/** 定时任务的模块级入口：隔离 adapter 与仓储、服务实现。 */
export function executeImportJobCleanup() {
  return runImportJobCleanup(createImportJobCleanupRepository());
}
