import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ChangeEvent } from "react";

import {
  dataImportErrorCodes,
  dataImportErrorMessages,
} from "internal/dataImport";
import {
  makeAnalyzeImportFileResult,
  makeIncomeExpenseUnit,
} from "test/mocks/dataImport";

import { useDataImportForm } from "./useDataImportForm";

const analyzeImportFileMock = vi.hoisted(() => vi.fn());
const startMock = vi.hoisted(() => vi.fn());
const resetStartMock = vi.hoisted(() => vi.fn());

vi.mock("internal/dataImport", async (importOriginal) => ({
  ...(await importOriginal<typeof import("internal/dataImport")>()),
  analyzeImportFile: analyzeImportFileMock,
}));

vi.mock("templates/settings/useImportJobStart", () => ({
  useImportJobStart: () => ({
    error: null,
    isStarting: false,
    phase: null,
    resetStart: resetStartMock,
    start: startMock,
  }),
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function mockAnalyzeImportFile(totalCount: number) {
  analyzeImportFileMock.mockResolvedValue(
    makeAnalyzeImportFileResult(totalCount),
  );
}

function renderForm(
  holderMembers: { displayName: string; userId: string }[] = [],
) {
  return renderHook(() =>
    useDataImportForm({
      createJobAction: vi.fn(),
      holderMembers,
      ledgerId: "ledger",
      startJobAction: vi.fn(),
    }),
  );
}

async function selectFileAndCheckFormat(
  result: { current: ReturnType<typeof useDataImportForm> },
  fileName = "data.xlsx",
) {
  const file = new File(["binary"], fileName);
  await act(async () => {
    await result.current.handleFileChange({
      target: { files: [file] },
    } as unknown as ChangeEvent<HTMLInputElement>);
  });
}

describe("useDataImportForm 浏览器端解析与开始导入", () => {
  beforeEach(() => {
    analyzeImportFileMock.mockReset();
    startMock.mockReset();
    resetStartMock.mockReset();
  });

  it("统计照片张数，开始导入时把文件名、全部单元与照片交给后台导入", async () => {
    const units = [makeIncomeExpenseUnit()];
    const photosByRow = new Map([
      [
        2,
        ["照片1", "照片2"].map((columnName) => ({
          bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]),
          columnName,
          mimeType: "image/jpeg",
          rowNumber: 2,
        })),
      ],
    ]);
    analyzeImportFileMock.mockResolvedValue({
      photosByRow,
      result: {
        ok: true,
        summary: {
          balanceAdjustmentCount: 0,
          incomeExpenseCount: 1,
          transferCount: 0,
        },
      },
      units,
    });
    const { result } = renderForm();
    await selectFileAndCheckFormat(result);
    expect(result.current.photoCount).toBe(2);

    await act(async () => {
      await result.current.handleStartImport();
    });

    expect(startMock).toHaveBeenCalledWith({
      fileName: "data.xlsx",
      holderMapping: {},
      photosByRow,
      units,
    });
  });

  it("换文件时清掉上一次开始导入的错误", async () => {
    mockAnalyzeImportFile(1);
    const { result } = renderForm();

    await selectFileAndCheckFormat(result);

    expect(resetStartMock).toHaveBeenCalled();
  });

  it("检查没通过时不开始导入", async () => {
    analyzeImportFileMock.mockResolvedValue({
      result: { issues: [], ok: false },
      units: [],
    });
    const { result } = renderForm();
    await selectFileAndCheckFormat(result);

    await act(async () => {
      await result.current.handleStartImport();
    });

    expect(startMock).not.toHaveBeenCalled();
  });

  it("更换文件后忽略旧解析结果，且允许新文件立即重新检查", async () => {
    const oldCheck = deferred<ReturnType<typeof makeAnalyzeImportFileResult>>();
    const newCheck = deferred<ReturnType<typeof makeAnalyzeImportFileResult>>();
    analyzeImportFileMock
      .mockImplementationOnce(() => oldCheck.promise)
      .mockImplementationOnce(() => newCheck.promise);
    const { result } = renderForm();
    const pick = (name: string) => {
      return result.current.handleFileChange({
        target: { files: [new File(["bytes"], name)] },
      } as unknown as ChangeEvent<HTMLInputElement>);
    };
    let oldPromise!: Promise<void>;
    act(() => {
      oldPromise = pick("old.xlsx");
    });
    let newPromise!: Promise<void>;
    act(() => {
      newPromise = pick("new.xlsx");
    });
    expect(result.current.isChecking).toBe(true);
    await act(async () => {
      newCheck.resolve(makeAnalyzeImportFileResult(2));
      await newPromise;
    });
    expect(result.current.validationState.result).toMatchObject({
      ok: true,
      summary: { transferCount: 2 },
    });
    await act(async () => {
      oldCheck.resolve(makeAnalyzeImportFileResult(1));
      await oldPromise;
    });
    expect(result.current.selectedFileName).toBe("new.xlsx");
    expect(result.current.validationState.result).toMatchObject({
      ok: true,
      summary: { transferCount: 2 },
    });
  });

  it("检查格式在浏览器端解析文件，解析结果写入校验状态", async () => {
    mockAnalyzeImportFile(3);
    const { result } = renderForm();

    await selectFileAndCheckFormat(result);

    expect(analyzeImportFileMock).toHaveBeenCalledOnce();
    expect(analyzeImportFileMock.mock.calls[0][0]).toBeInstanceOf(File);
    expect(result.current.validationState.result?.ok).toBe(true);
  });

  it("浏览器端解析抛出异常时展示错误提示而不是一直卡在检查中", async () => {
    analyzeImportFileMock.mockRejectedValue(new Error("out of memory"));
    const { result } = renderForm();

    await selectFileAndCheckFormat(result);

    expect(result.current.validationState.error).toBe(
      dataImportErrorMessages[dataImportErrorCodes.validationFailed],
    );
    expect(result.current.isChecking).toBe(false);
  });
});

describe("useDataImportForm 持有人映射", () => {
  const holderMembers = [{ displayName: "张三", userId: "user-1" }];

  beforeEach(() => {
    analyzeImportFileMock.mockReset();
    startMock.mockReset();
  });

  function setup(fromAccountHolder: string | null) {
    analyzeImportFileMock.mockResolvedValue(
      makeAnalyzeImportFileResult(2, fromAccountHolder),
    );
    return renderForm(holderMembers);
  }

  it("存在未匹配持有人时汇总待映射姓名", async () => {
    const { result } = setup("小明");

    await selectFileAndCheckFormat(result);

    expect(result.current.holderMappingCandidates).toEqual([
      { name: "小明", recordCount: 2, reason: "unmatched" },
    ]);
  });

  it("持有人都能唯一匹配时没有待映射姓名", async () => {
    const { result } = setup("张三");

    await selectFileAndCheckFormat(result);

    expect(result.current.holderMappingCandidates).toEqual([]);
  });

  it("继续导入时带上持有人映射", async () => {
    const { result } = setup("小明");
    await selectFileAndCheckFormat(result);

    await act(async () => {
      await result.current.handleConfirmHolderMapping({
        小明: { kind: "member", userId: "user-1" },
      });
    });

    expect(startMock).toHaveBeenCalledWith(
      expect.objectContaining({
        holderMapping: { 小明: { kind: "member", userId: "user-1" } },
      }),
    );
  });

  it("取消映射放弃本次导入，保留文件、清空解析结果且不开始导入", async () => {
    const { result } = setup("小明");
    await selectFileAndCheckFormat(result);

    act(() => {
      result.current.handleCancelHolderMapping();
    });

    expect(startMock).not.toHaveBeenCalled();
    expect(result.current.holderMappingCandidates).toEqual([]);
    expect(result.current.validationState).toEqual({});
    expect(result.current.selectedFileName).toBe("data.xlsx");
  });
});
