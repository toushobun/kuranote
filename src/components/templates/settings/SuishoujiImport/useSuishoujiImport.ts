"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

import type { AccountType } from "internal/account";
import {
  analyzeSuishoujiImport,
  dataImportErrorCodes,
  dataImportErrorMessages,
  isSuishoujiCrossCurrencyTransfer,
  listSuishoujiAccounts,
  maxImportFileSizeBytes,
  parseSuishoujiWorkbook,
  recognizeNoteMerchants,
  suishoujiCategoryName,
  suishoujiOriginKey,
  type ImportValidationIssue,
  type SuishoujiImportDecisions,
  type SuishoujiRowOrigin,
  type SuishoujiTransferRow,
  type SuishoujiWorkbook,
} from "internal/dataImport";
import {
  fetchDailyTransferRate,
  type LoadDailyTransferRate,
} from "lib/api/dailyExchangeRate";
import { prefillTransferTargetAmount } from "organisms/transactions/TransferReceipt/transferCurrency";
import type { DataImportBatchStateAction } from "types/dataImport";
import { useDataImportExecution } from "templates/settings/useDataImportExecution";
import type { ImportRowOriginResolver } from "utils/groupDataImportIssues";

export type NoMerchantMode = "import" | "fix";

type LoadedFile = {
  workbook: SuishoujiWorkbook;
  recognition: ReturnType<typeof recognizeNoteMerchants>;
};

const targetAmountColumn = "到账金额";

const emptyDecisions: SuishoujiImportDecisions = {
  acceptedNoteMerchants: new Map(),
  accountTypes: new Map(),
  includePhotos: true,
  projectToNote: true,
  transferTargetAmounts: new Map(),
};

/**
 * 跨币种转账按转账当天的参考汇率预填到账金额（与记账页转账相同）；
 * 查不到汇率时留空，由用户填写。
 */
async function prefillTransferTargetAmounts(
  transfers: readonly SuishoujiTransferRow[],
  loadDailyRate: LoadDailyTransferRate,
) {
  const crossCurrency = transfers.filter(isSuishoujiCrossCurrencyTransfer);
  const controller = new AbortController();
  const rates = new Map<string, Promise<number | null>>();
  const rateOf = (row: SuishoujiTransferRow) => {
    const query = {
      date: row.dateText.slice(0, 10),
      from: row.fromAccount.currency,
      to: row.toAccount.currency,
    };
    const key = `${query.from}|${query.to}|${query.date}`;
    if (!rates.has(key))
      rates.set(
        key,
        loadDailyRate(query, controller.signal)
          .then((result) => result?.rate ?? null)
          .catch(() => null),
      );
    return rates.get(key)!;
  };
  const entries = await Promise.all(
    crossCurrency.map(
      async (row) =>
        [
          row.origin.rowNumber,
          prefillTransferTargetAmount(
            row.amount,
            row.fromAccount.currency,
            row.toAccount.currency,
            await rateOf(row),
          ),
        ] as const,
    ),
  );
  return new Map(entries);
}

/** 随手记导入页的状态：读文件、商家 / 账户类型 / 照片的选择、校验与执行（#876）。 */
export function useSuishoujiImport({
  executeBatchAction,
  knownMerchantNames,
  ledgerId,
  loadDailyRate = fetchDailyTransferRate,
}: {
  executeBatchAction: DataImportBatchStateAction;
  knownMerchantNames: readonly string[];
  ledgerId?: string;
  loadDailyRate?: LoadDailyTransferRate;
}) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [fileError, setFileError] = useState<string>();
  const [loaded, setLoaded] = useState<LoadedFile | null>(null);
  const [decisions, setDecisions] =
    useState<SuishoujiImportDecisions>(emptyDecisions);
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

  /** 改了导入选择就重新转换并校验，问题列表随之更新。 */
  function updateDecisions(patch: Partial<SuishoujiImportDecisions>) {
    const next = { ...decisions, ...patch };
    setDecisions(next);
    if (loaded) analyze(loaded, next);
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
    setDecisions(emptyDecisions);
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
      const transferTargetAmounts = await prefillTransferTargetAmounts(
        parsed.workbook.transfers,
        loadDailyRate,
      );
      if (!isCurrentCheck()) return;
      const nextDecisions = {
        ...emptyDecisions,
        acceptedNoteMerchants: nextAccepted,
        accountTypes: nextAccountTypes,
        transferTargetAmounts,
      };
      setLoaded(nextLoaded);
      setDecisions(nextDecisions);
      analyze(nextLoaded, nextDecisions);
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
        decisions.acceptedNoteMerchants.has(source.groupKey)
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
      crossCurrencyTransfers: workbook.transfers.filter(
        isSuishoujiCrossCurrencyTransfer,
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
  }, [loaded, decisions.acceptedNoteMerchants]);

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
  // 跨币种转账的到账金额问题在转账卡片里就地提示，不再列进问题清单。
  const listedIssues = issues.filter(
    (issue) =>
      !(
        issue.kind === "row" &&
        issue.sheet === "transfer" &&
        issue.column === targetAmountColumn
      ),
  );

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

  return {
    blockedByFix,
    canStart,
    execution,
    fileError,
    fileName,
    groups: loaded?.recognition.groups ?? [],
    handleFileChange,
    handleStartImport,
    decisions,
    isChecking,
    issues: listedIssues,
    noMerchantMode,
    rowOrigin,
    setAcceptedNoteMerchants: (
      acceptedNoteMerchants: ReadonlyMap<string, string>,
    ) => updateDecisions({ acceptedNoteMerchants }),
    setAccountType: (key: string, type: AccountType) =>
      updateDecisions({
        accountTypes: new Map(decisions.accountTypes).set(key, type),
      }),
    setIncludePhotos: (includePhotos: boolean) =>
      updateDecisions({ includePhotos }),
    setNoMerchantMode,
    setProjectToNote: (projectToNote: boolean) =>
      updateDecisions({ projectToNote }),
    setTransferTargetAmount: (rowNumber: number, amount: string) =>
      updateDecisions({
        transferTargetAmounts: new Map(decisions.transferTargetAmounts).set(
          rowNumber,
          amount,
        ),
      }),
    summary,
  };
}
