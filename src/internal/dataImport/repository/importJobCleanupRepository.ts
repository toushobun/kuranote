import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { importJobFileBucket } from "internal/dataImport/schema";
import { createServiceRoleSupabaseClient } from "internal/shared/supabase/serviceRoleClient";

const maxPerStep = 500;
const removeBatchSize = 100;

export interface ImportJobCleanupRepository {
  /** 删除超过保留期的导入记录与上传途中丢下的任务，返回删除的任务数。 */
  deleteExpiredJobs(): Promise<number>;
  /** 删除任务已不存在的上传文件。 */
  removeOrphanFiles(): Promise<{ failed: number; removed: number }>;
}

/** 后台导入（#1242）定时清理：只在 Cron 中使用 service_role。 */
export function createImportJobCleanupRepository(
  supabase: SupabaseClient = createServiceRoleSupabaseClient(),
): ImportJobCleanupRepository {
  return {
    async deleteExpiredJobs() {
      const { data, error } = await supabase.rpc("delete_expired_import_jobs", {
        p_limit: maxPerStep,
      });
      if (error || typeof data !== "number")
        throw new Error("import_job_cleanup_jobs_failed");
      return data;
    },

    async removeOrphanFiles() {
      const { data, error } = await supabase.rpc(
        "list_orphan_import_job_files",
        { p_limit: maxPerStep },
      );
      if (error) throw new Error("import_job_cleanup_files_query_failed");
      const paths = ((data ?? []) as { name: string }[]).map((row) => row.name);
      let removed = 0;
      let failed = 0;
      for (let index = 0; index < paths.length; index += removeBatchSize) {
        const batch = paths.slice(index, index + removeBatchSize);
        try {
          const result = await supabase.storage
            .from(importJobFileBucket)
            .remove(batch);
          if (result.error) failed += batch.length;
          else removed += batch.length;
        } catch {
          failed += batch.length;
        }
      }
      return { failed, removed };
    },
  };
}
