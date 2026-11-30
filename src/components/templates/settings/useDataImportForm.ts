"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { validateImportLinkRates } from "utils/dataImportLinkRates";
import { prepareImportPhotoBatch } from "utils/dataImportPhotoBatch";
import type { AccountImportHolder } from "internal/account";
import {
  analyzeImportFile,
  collectHolderMappingCandidates,
  dataImportErrorCodes,
  dataImportErrorMessages,
  getImportIncomeLinkFeatureIssue,
  importBatchSize,
  type EmbeddedWorksheetPhoto,
  type ImportExecutionResult,
  type ImportExecutionUnit,
  type ImportHolderMapping,
  type ImportHolderMappingCandidate,
} from "internal/dataImport";
import type {
  DataImportActionState,
  DataImportBatchStateAction,
} from "types/dataImport";
const initialValidationState: DataImportActionState = {};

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

export function useDataImportForm(
  executeBatchAction: DataImportBatchStateAction,
  holderMembers: AccountImportHolder[] = [],
  ledgerId?: string,
  transactionItemSpecialStatusEnabled = false,
) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationState, setValidationState] = useState<DataImportActionState>(
    initialValidationState,
  );
  const [isChecking, setIsChecking] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [executionResult, setExecutionResult] =
    useState<ImportExecutionResult | null>(null);
  const [executionStatus, setExecutionStatus] = useState<
    "completed" | "importing" | null
  >(null);
  // 无法唯一匹配账本成员的持有人姓名；非空时「开始导入」前需要先做持有人映射。
  const [holderMappingCandidates, setHolderMappingCandidates] = useState<
    ImportHolderMappingCandidate[]
  >([]);
  const [photoUploadProgress, setPhotoUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const mountedRef = useRef(true);
  const runTokenRef = useRef(0);
  // 浏览器端「检查格式」解析出的全部执行单元，「开始导入」按批切片发给服务端。
  const unitsRef = useRef<ImportExecutionUnit[]>([]);
  const photosRef = useRef<Map<number, EmbeddedWorksheetPhoto[]>>(new Map());
  const [photoCount, setPhotoCount] = useState(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runTokenRef.current += 1;
    };
  }, []);

  function resetAfterFileChange(file: File | null) {
    runTokenRef.current += 1;
    unitsRef.current = [];
    photosRef.current.clear();
    setPhotoCount(0);
    setSelectedFile(file);
    setIsChecking(false);
    setValidationState(initialValidationState);
    setHolderMappingCandidates([]);
    setExecutionError(null);
    setExecutionResult(null);
    setExecutionStatus(null);
    setPhotoUploadProgress(null);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    if (isImporting) return;
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    resetAfterFileChange(file);

    const checkToken = runTokenRef.current;
    setIsChecking(true);
    setExecutionError(null);
    setExecutionResult(null);
    setExecutionStatus(null);

    try {
      const analysis = await analyzeImportFile(file);
      const { result: parsedResult, units, photosByRow } = analysis;
      if (!mountedRef.current || runTokenRef.current !== checkToken) return;
      const featureIssue = getImportIncomeLinkFeatureIssue(
        units,
        transactionItemSpecialStatusEnabled,
      );
      const issues = featureIssue
        ? [{ kind: "structural" as const, message: featureIssue }]
        : parsedResult.ok
          ? await validateImportLinkRates(units, new Date().getTimezoneOffset())
          : [];
      const result = issues.length
        ? { ok: false as const, issues }
        : parsedResult;
      // 换文件或退出页面后，旧解析结果不能覆盖新文件的单元及照片。
      if (!mountedRef.current || runTokenRef.current !== checkToken) return;
      unitsRef.current = result.ok ? units : [];
      photosRef.current = photosByRow ?? new Map();
      setPhotoCount(
        result.ok
          ? [...photosRef.current.values()].reduce(
              (total, photos) => total + photos.length,
              0,
            )
          : 0,
      );
      if (mountedRef.current) {
        setHolderMappingCandidates(
          result.ok ? collectHolderMappingCandidates(units, holderMembers) : [],
        );
        setValidationState({ result });
      }
    } catch {
      if (mountedRef.current && runTokenRef.current === checkToken) {
        setValidationState({
          error: dataImportErrorMessages[dataImportErrorCodes.validationFailed],
        });
      }
    } finally {
      if (mountedRef.current && runTokenRef.current === checkToken) {
        setIsChecking(false);
      }
    }
  }

  async function startImport(holderMapping: ImportHolderMapping) {
    if (
      !selectedFile ||
      !validationState.result?.ok ||
      isChecking ||
      isImporting
    ) {
      return;
    }

    const units = unitsRef.current;
    const totalCount = units.length;
    if (totalCount === 0) return;
    // 首批可能携带「新建待邀请成员」意图；服务端创建后返回已解析的映射，后续批次
    // 只提交解析结果，不再重复提交新建意图。请求失败时不自动重试。
    let currentHolderMapping = holderMapping;
    const expenseItemIds: Record<string, string> = {};
    let aggregate = createEmptyExecutionResult();
    let offset = 0;
    let uploadedPhotoCount = 0;
    const totalPhotos = photoCount;
    const timeZoneOffsetMinutes = new Date().getTimezoneOffset();
    const runToken = runTokenRef.current + 1;
    runTokenRef.current = runToken;
    setExecutionError(null);
    setExecutionResult(aggregate);
    setExecutionStatus("importing");
    setPhotoUploadProgress(null);
    setIsImporting(true);

    try {
      while (mountedRef.current && runTokenRef.current === runToken) {
        const batchUnits = units.slice(offset, offset + importBatchSize);
        let state: Awaited<ReturnType<DataImportBatchStateAction>>;

        if (
          batchUnits.some(
            (unit) =>
              unit.kind === "incomeExpense" &&
              (photosRef.current.get(unit.group.rowNumbers[0])?.length ?? 0) >
                0,
          )
        ) {
          setPhotoUploadProgress({
            done: uploadedPhotoCount,
            total: totalPhotos,
          });
        }
        const prepared = await prepareImportPhotoBatch(
          batchUnits,
          photosRef.current,
          {
            ledgerId,
            onPhotoUploaded: () => {
              if (!mountedRef.current || runTokenRef.current !== runToken)
                return;
              uploadedPhotoCount += 1;
              setPhotoUploadProgress({
                done: uploadedPhotoCount,
                total: totalPhotos,
              });
            },
          },
        );
        // 图片上传是额外的异步阶段：切换文件或离开页面后不能再提交数据。
        if (!mountedRef.current || runTokenRef.current !== runToken) return;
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
            : {
                batch: {
                  createdPlaceholderCount: 0,
                  details: [],
                  failureCount: 0,
                  holderMissingCount: 0,
                  successCount: 0,
                },
              };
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

        if (!mountedRef.current || runTokenRef.current !== runToken) return;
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
      if (mountedRef.current && runTokenRef.current === runToken) {
        setExecutionError(executionFailedMessage);
        setExecutionStatus(null);
      }
    } finally {
      if (mountedRef.current && runTokenRef.current === runToken) {
        setIsImporting(false);
        setPhotoUploadProgress(null);
      }
    }
  }

  function handleStartImport() {
    return startImport({});
  }

  /** 取消映射即放弃本次导入：保留已选文件，清掉解析结果，不向服务端发送任何请求。 */
  function handleCancelHolderMapping() {
    resetAfterFileChange(selectedFile);
  }

  return {
    executionError,
    executionResult,
    executionStatus,
    handleCancelHolderMapping,
    handleConfirmHolderMapping: startImport,
    handleFileChange,
    handleStartImport,
    holderMappingCandidates,
    isChecking,
    isImporting,
    selectedFileName: selectedFile?.name ?? null,
    photoCount,
    photoUploadProgress,
    validationState,
  };
}
