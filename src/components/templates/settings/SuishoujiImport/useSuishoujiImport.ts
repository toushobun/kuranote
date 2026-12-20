"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

import type { AccountType } from "internal/account";
import {
  analyzeSuishoujiImport,
  dataImportErrorCodes,
  dataImportErrorMessages,
  listSuishoujiAccounts,
  maxImportFileSizeBytes,
  parseSuishoujiWorkbook,
  recognizeNoteMerchants,
  suishoujiCategoryName,
  suishoujiOriginKey,
  type ImportValidationIssue,
  type SuishoujiImportDecisions,
  type SuishoujiRowOrigin,
  type SuishoujiWorkbook,
} from "internal/dataImport";
import type { DataImportBatchStateAction } from "types/dataImport";
import { useDataImportExecution } from "templates/settings/useDataImportExecution";
import type { ImportRowOriginResolver } from "utils/groupDataImportIssues";

export type NoMerchantMode = "import" | "fix";

type LoadedFile = {
  workbook: SuishoujiWorkbook;
  recognition: ReturnType<typeof recognizeNoteMerchants>;
};

/** 随手记导入页的状态：读文件、商家 / 账户类型 / 照片的选择、校验与执行（#876）。 */
export function useSuishoujiImport({
  executeBatchAction,
  knownMerchantNames,
  ledgerId,
}: {
  executeBatchAction: DataImportBatchStateAction;
  knownMerchantNames: readonly string[];
  ledgerId?: string;
}) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [fileError, setFileError] = useState<string>();
  const [loaded, setLoaded] = useState<LoadedFile | null>(null);
  const [acceptedNoteMerchants, setAcceptedNoteMerchants] = useState<
    ReadonlyMap<string, string>
  >(new Map());
  const [accountTypes, setAccountTypes] = useState<
    ReadonlyMap<string, AccountType>
  >(new Map());
  const [includePhotos, setIncludePhotos] = useState(true);
  const [projectToNote, setProjectToNote] = useState(true);
  const [noMerchantMode, setNoMerchantMode] =
    useState<NoMerchantMode>("import");
  const [issues, setIssues] = useState<ImportValidationIssue[]>([]);
  const [origins, setOrigins] = useState<Map<string, SuishoujiRowOrigin>>(
    new Map(),
  );
  const execution = useDataImportExecution(executeBatchAction, ledgerId);
  const mountedRef = useRef(true);
  const checkTokenRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      checkTokenRef.current += 1;
    };
  }, []);

  const decisions: SuishoujiImportDecisions = {
    acceptedNoteMerchants,
    accountTypes,
    includePhotos,
    projectToNote,
  };

  function analyze(file: LoadedFile, nextDecisions: SuishoujiImportDecisions) {
    const analysis = analyzeSuishoujiImport(
      file.workbook,
      file.recognition.sources,
      nextDecisions,
    );
    setOrigins(analysis.origins);
    setIssues(analysis.result.ok ? [] : analysis.result.issues);
    return analysis;
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    if (execution.isImporting) return;
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    checkTokenRef.current += 1;
    const checkToken = checkTokenRef.current;
    const isCurrentCheck = () =>
      mountedRef.current && checkTokenRef.current === checkToken;
    execution.resetExecution();
    setFileName(file.name);
    setFileError(undefined);
    setLoaded(null);
    setIssues([]);
    setNoMerchantMode("import");
    setIncludePhotos(true);
    setProjectToNote(true);
    if (file.size > maxImportFileSizeBytes) {
      setFileError(dataImportErrorMessages[dataImportErrorCodes.fileTooLarge]);
      return;
    }
    setIsChecking(true);
    try {
      const parsed = await parseSuishoujiWorkbook(await file.arrayBuffer());
      if (!isCurrentCheck()) return;
      if (!parsed.ok) {
        setFileError(parsed.message);
        return;
      }
      const recognition = recognizeNoteMerchants(
        parsed.workbook.incomeExpenses,
        knownMerchantNames,
      );
      const nextLoaded = { recognition, workbook: parsed.workbook };
      const nextAccepted = new Map(
        recognition.groups
          .filter((group) => group.known)
          .map((group) => [group.key, group.merchantName]),
      );
      const nextAccountTypes = new Map(
        listSuishoujiAccounts(parsed.workbook).map((account) => [
          account.key,
          account.guessedType,
        ]),
      );
      setLoaded(nextLoaded);
      setAcceptedNoteMerchants(nextAccepted);
      setAccountTypes(nextAccountTypes);
      analyze(nextLoaded, {
        acceptedNoteMerchants: nextAccepted,
        accountTypes: nextAccountTypes,
        includePhotos: true,
        projectToNote: true,
      });
    } catch {
      if (isCurrentCheck())
        setFileError(
          dataImportErrorMessages[dataImportErrorCodes.validationFailed],
        );
    } finally {
      if (isCurrentCheck()) setIsChecking(false);
    }
  }

  const summary = useMemo(() => {
    if (!loaded) return null;
    const { recognition, workbook } = loaded;
    const rows = workbook.incomeExpenses;
    let columnCount = 0;
    let noteCount = 0;
    let candidateCount = 0;
    const noMerchantRows: typeof rows = [];
    recognition.sources.forEach((source, index) => {
      if (source.kind === "column") columnCount += 1;
      else if (
        source.kind === "note" &&
        acceptedNoteMerchants.has(source.groupKey)
      )
        noteCount += 1;
      else {
        if (source.kind === "note") candidateCount += 1;
        noMerchantRows.push(rows[index]!);
      }
    });
    const renamedCategories = [
      ...new Set(
        rows.flatMap((row) =>
          [row.parentCategoryName, row.childCategoryName].filter(
            (name) => suishoujiCategoryName(name) !== name,
          ),
        ),
      ),
    ];
    return {
      accounts: listSuishoujiAccounts(workbook),
      candidateCount,
      columnCount,
      counts: {
        balanceAdjustment: workbook.adjustments.length,
        expense: rows.filter((row) => row.type === "expense").length,
        income: rows.filter((row) => row.type === "income").length,
        transfer: workbook.transfers.length,
      },
      crossCurrencyTransferRows: workbook.crossCurrencyTransfers.map(
        (row) => row.origin.rowNumber,
      ),
      hasMemberColumn: workbook.hasMemberColumn,
      hasLiabilityRows: workbook.adjustments.some(
        (row) => row.origin.sheet === "负债变更",
      ),
      noMerchantRows,
      noteCount,
      projectRowCount: [
        ...rows,
        ...workbook.transfers,
        ...workbook.adjustments,
      ].filter((row) => row.project).length,
      photoCount: rows.reduce((total, row) => total + row.photos.length, 0),
      renamedCategories,
      transferPhotoCount: workbook.transferPhotoCount,
    };
  }, [loaded, acceptedNoteMerchants]);

  const rowOrigin: ImportRowOriginResolver = (sheet, rowNumber) => {
    const origin = origins.get(suishoujiOriginKey(sheet, rowNumber));
    return origin
      ? { rowNumber: origin.rowNumber, sheetLabel: origin.sheet }
      : undefined;
  };

  const blockedByFix =
    noMerchantMode === "fix" && (summary?.noMerchantRows.length ?? 0) > 0;
  const canStart =
    Boolean(loaded) && !isChecking && issues.length === 0 && !blockedByFix;

  async function handleStartImport() {
    if (!loaded || !canStart) return;
    const analysis = analyze(loaded, decisions);
    if (!analysis.result.ok) return;
    await execution.startExecution({
      holderMapping: {},
      photosByRow: analysis.photosByRow ?? new Map(),
      units: analysis.units,
    });
  }

  function setAccountType(key: string, type: AccountType) {
    setAccountTypes((current) => new Map(current).set(key, type));
  }

  return {
    acceptedNoteMerchants,
    accountTypes,
    blockedByFix,
    canStart,
    execution,
    fileError,
    fileName,
    groups: loaded?.recognition.groups ?? [],
    handleFileChange,
    handleStartImport,
    includePhotos,
    isChecking,
    issues,
    noMerchantMode,
    projectToNote,
    rowOrigin,
    setAcceptedNoteMerchants,
    setAccountType,
    setIncludePhotos,
    setNoMerchantMode,
    setProjectToNote,
    summary,
  };
}
