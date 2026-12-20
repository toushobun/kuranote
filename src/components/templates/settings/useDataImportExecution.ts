"use client";

import { useEffect, useRef, useState } from "react";

import { prepareImportPhotoBatch } from "utils/dataImportPhotoBatch";
import {
  dataImportErrorCodes,
  dataImportErrorMessages,
  importBatchSize,
  type EmbeddedWorksheetPhoto,
  type ImportExecutionResult,
  type ImportExecutionUnit,
  type ImportHolderMapping,
} from "internal/dataImport";
import type { DataImportBatchStateAction } from "types/dataImport";

const executionFailedMessage =
  dataImportErrorMessages[dataImportErrorCodes.executionFailed];

function createEmptyExecutionResult(): ImportExecutionResult {
  return {
    createdPlaceholderCount: 0,
    details: [],
    failureCount: 0,
    holderMissingCount: 0,
    successCount: 0,
  };
}

export type DataImportExecutionInput = {
  holderMapping: ImportHolderMapping;
  photosByRow: ReadonlyMap<number, EmbeddedWorksheetPhoto[]>;
  units: ImportExecutionUnit[];
};

/**
 * 「开始导入」的执行部分：按批把浏览器端解析好的执行单元（及照片）发给服务端，
 * 汇总结果。数据导入页与随手记导入页共用（#876）。
 */
export function useDataImportExecution(
  executeBatchAction: DataImportBatchStateAction,
  ledgerId?: string,
) {
  const [isImporting, setIsImporting] = useState(false);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [executionResult, setExecutionResult] =
    useState<ImportExecutionResult | null>(null);
  const [executionStatus, setExecutionStatus] = useState<
    "completed" | "importing" | null
  >(null);
  const [photoUploadProgress, setPhotoUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const mountedRef = useRef(true);
  const runTokenRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runTokenRef.current += 1;
    };
  }, []);

  /** 换文件等场景：停止正在进行的导入，清空执行状态。 */
  function resetExecution() {
    runTokenRef.current += 1;
    setExecutionError(null);
    setExecutionResult(null);
    setExecutionStatus(null);
    setPhotoUploadProgress(null);
    setIsImporting(false);
  }

  async function startExecution({
    holderMapping,
    photosByRow,
    units,
  }: DataImportExecutionInput) {
    const totalCount = units.length;
    if (totalCount === 0 || isImporting) return;
    // 首批可能携带「新建待邀请成员」意图；服务端创建后返回已解析的映射，后续批次
    // 只提交解析结果，不再重复提交新建意图。请求失败时不自动重试。
    let currentHolderMapping = holderMapping;
    const expenseItemIds: Record<string, string> = {};
    let aggregate = createEmptyExecutionResult();
    let offset = 0;
    let uploadedPhotoCount = 0;
    const totalPhotos = [...photosByRow.values()].reduce(
      (total, photos) => total + photos.length,
      0,
    );
    const timeZoneOffsetMinutes = new Date().getTimezoneOffset();
    const runToken = runTokenRef.current + 1;
    runTokenRef.current = runToken;
    const isCurrentRun = () =>
      mountedRef.current && runTokenRef.current === runToken;
    setExecutionError(null);
    setExecutionResult(aggregate);
    setExecutionStatus("importing");
    setPhotoUploadProgress(null);
    setIsImporting(true);

    try {
      while (isCurrentRun()) {
        const batchUnits = units.slice(offset, offset + importBatchSize);
        let state: Awaited<ReturnType<DataImportBatchStateAction>>;

        if (
          batchUnits.some(
            (unit) =>
              unit.kind === "incomeExpense" &&
              (photosByRow.get(unit.group.rowNumbers[0])?.length ?? 0) > 0,
          )
        ) {
          setPhotoUploadProgress({
            done: uploadedPhotoCount,
            total: totalPhotos,
          });
        }
        const prepared = await prepareImportPhotoBatch(
          batchUnits,
          photosByRow,
          {
            ledgerId,
            onPhotoUploaded: () => {
              if (!isCurrentRun()) return;
              uploadedPhotoCount += 1;
              setPhotoUploadProgress({
                done: uploadedPhotoCount,
                total: totalPhotos,
              });
            },
          },
        );
        // 图片上传是额外的异步阶段：切换文件或离开页面后不能再提交数据。
        if (!isCurrentRun()) return;
        setPhotoUploadProgress(null);
        const formData = new FormData();
        formData.set("units", JSON.stringify(prepared.units));
        const previousExpenseItemIds = Object.fromEntries(
          prepared.units.flatMap((unit) =>
            unit.kind === "incomeExpense"
              ? unit.group.items.flatMap((item) => {
                  const row = String(item.originalExpenseRow);
                  const id = expenseItemIds[row];
                  return id ? [[row, id]] : [];
                })
              : [],
          ),
        );
        if (Object.keys(previousExpenseItemIds).length)
          formData.set(
            "previousExpenseItemIds",
            JSON.stringify(previousExpenseItemIds),
          );
        formData.set("holderMapping", JSON.stringify(currentHolderMapping));
        formData.set("timeZoneOffsetMinutes", String(timeZoneOffsetMinutes));
        state =
          prepared.units.length > 0
            ? await executeBatchAction({}, formData)
            : { batch: createEmptyExecutionResult() };
        if (state.batch) {
          state = {
            ...state,
            batch: {
              ...state.batch,
              details: [...prepared.failedDetails, ...state.batch.details],
              failureCount:
                prepared.failedDetails.length + state.batch.failureCount,
            },
          };
        }

        if (!isCurrentRun()) return;
        if (state.error || !state.batch) {
          setExecutionError(state.error ?? executionFailedMessage);
          setExecutionStatus(null);
          return;
        }

        Object.assign(expenseItemIds, state.batch.createdExpenseItemIds);
        if (state.resolvedHolderMapping) {
          currentHolderMapping = state.resolvedHolderMapping;
        }
        aggregate = {
          createdPlaceholderCount:
            aggregate.createdPlaceholderCount +
            state.batch.createdPlaceholderCount,
          details: [...aggregate.details, ...state.batch.details],
          failureCount: aggregate.failureCount + state.batch.failureCount,
          holderMissingCount:
            aggregate.holderMissingCount + state.batch.holderMissingCount,
          successCount: aggregate.successCount + state.batch.successCount,
        };
        setExecutionResult(aggregate);
        offset += batchUnits.length;

        if (offset >= totalCount) {
          setExecutionStatus("completed");
          return;
        }
      }
    } catch {
      // 网络中断、请求超时等导致某一批请求直接抛出：已写入的批次不会回滚，
      // 这里只负责让界面退出「导入中」并给出提示，避免一直停在转圈状态。
      if (isCurrentRun()) {
        setExecutionError(executionFailedMessage);
        setExecutionStatus(null);
      }
    } finally {
      if (isCurrentRun()) {
        setIsImporting(false);
        setPhotoUploadProgress(null);
      }
    }
  }

  return {
    executionError,
    executionResult,
    executionStatus,
    isImporting,
    photoUploadProgress,
    resetExecution,
    startExecution,
  };
}
