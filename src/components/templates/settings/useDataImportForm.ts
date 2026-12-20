"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { validateImportLinkRates } from "utils/dataImportLinkRates";
import type { AccountImportHolder } from "internal/account";
import {
  analyzeImportFile,
  collectHolderMappingCandidates,
  dataImportErrorCodes,
  dataImportErrorMessages,
  getImportIncomeLinkFeatureIssue,
  type EmbeddedWorksheetPhoto,
  type ImportExecutionUnit,
  type ImportHolderMapping,
  type ImportHolderMappingCandidate,
} from "internal/dataImport";
import type {
  DataImportActionState,
  DataImportBatchStateAction,
} from "types/dataImport";
import { useDataImportExecution } from "templates/settings/useDataImportExecution";
const initialValidationState: DataImportActionState = {};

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
  // 无法唯一匹配账本成员的持有人姓名；非空时「开始导入」前需要先做持有人映射。
  const [holderMappingCandidates, setHolderMappingCandidates] = useState<
    ImportHolderMappingCandidate[]
  >([]);
  const execution = useDataImportExecution(executeBatchAction, ledgerId);
  const mountedRef = useRef(true);
  const checkTokenRef = useRef(0);
  // 浏览器端「检查格式」解析出的全部执行单元，「开始导入」按批切片发给服务端。
  const unitsRef = useRef<ImportExecutionUnit[]>([]);
  const photosRef = useRef<Map<number, EmbeddedWorksheetPhoto[]>>(new Map());
  const [photoCount, setPhotoCount] = useState(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      checkTokenRef.current += 1;
    };
  }, []);

  function resetAfterFileChange(file: File | null) {
    checkTokenRef.current += 1;
    execution.resetExecution();
    unitsRef.current = [];
    photosRef.current.clear();
    setPhotoCount(0);
    setSelectedFile(file);
    setIsChecking(false);
    setValidationState(initialValidationState);
    setHolderMappingCandidates([]);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    if (execution.isImporting) return;
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    resetAfterFileChange(file);

    const checkToken = checkTokenRef.current;
    const isCurrentCheck = () =>
      mountedRef.current && checkTokenRef.current === checkToken;
    setIsChecking(true);

    try {
      const analysis = await analyzeImportFile(file);
      const { result: parsedResult, units, photosByRow } = analysis;
      if (!isCurrentCheck()) return;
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
      if (!isCurrentCheck()) return;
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
      setHolderMappingCandidates(
        result.ok ? collectHolderMappingCandidates(units, holderMembers) : [],
      );
      setValidationState({ result });
    } catch {
      if (isCurrentCheck()) {
        setValidationState({
          error: dataImportErrorMessages[dataImportErrorCodes.validationFailed],
        });
      }
    } finally {
      if (isCurrentCheck()) {
        setIsChecking(false);
      }
    }
  }

  async function startImport(holderMapping: ImportHolderMapping) {
    if (!selectedFile || !validationState.result?.ok || isChecking) return;
    await execution.startExecution({
      holderMapping,
      photosByRow: photosRef.current,
      units: unitsRef.current,
    });
  }

  function handleStartImport() {
    return startImport({});
  }

  /** 取消映射即放弃本次导入：保留已选文件，清掉解析结果，不向服务端发送任何请求。 */
  function handleCancelHolderMapping() {
    resetAfterFileChange(selectedFile);
  }

  return {
    executionError: execution.executionError,
    executionResult: execution.executionResult,
    executionStatus: execution.executionStatus,
    handleCancelHolderMapping,
    handleConfirmHolderMapping: startImport,
    handleFileChange,
    handleStartImport,
    holderMappingCandidates,
    isChecking,
    isImporting: execution.isImporting,
    selectedFileName: selectedFile?.name ?? null,
    photoCount,
    photoUploadProgress: execution.photoUploadProgress,
    validationState,
  };
}
