import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => import("test/mocks/navigation"));
vi.mock(
  "lib/supabase/client",
  () => import("test/mocks/importJobStorageClient"),
);

import {
  dataImportErrorCodes,
  dataImportErrorMessages,
  importStructuralErrorMessages,
  importIncomeLinkErrorMessages,
  incomeExpenseImportErrorMessages,
  type ImportValidationResult,
} from "internal/dataImport";
import {
  makeAnalyzeImportFileResult,
  makeIncomeExpenseUnit,
  specialStatusImportRows,
} from "test/mocks/dataImport";
import {
  createImportJobActionMocks,
  importJobStorageUploadMock,
} from "test/mocks/importJobStorageClient";
import { routerMock } from "test/mocks/navigation";
import { DataImportTemplate } from "./DataImport";

const analyzeImportFileMock = vi.hoisted(() => vi.fn());

vi.mock("internal/dataImport", async (importOriginal) => ({
  ...(await importOriginal<typeof import("internal/dataImport")>()),
  analyzeImportFile: analyzeImportFileMock,
}));

function mockValidationResult(result: ImportValidationResult) {
  analyzeImportFileMock.mockResolvedValue({
    result,
    units: result.ok ? makeAnalyzeImportFileResult(1).units : [],
  });
}

function selectFile(name = "data.xlsx") {
  const input = screen.getByLabelText("选择文件") as HTMLInputElement;
  const file = new File(["binary"], name);
  fireEvent.change(input, { target: { files: [file] } });
  return file;
}

function renderTemplate({
  holderMembers = [],
  ...props
}: Partial<Parameters<typeof DataImportTemplate>[0]> = {}) {
  return render(
    <DataImportTemplate
      {...createImportJobActionMocks()}
      holderMembers={holderMembers}
      ledgerId="ledger-1"
      transactionItemSpecialStatusEnabled={true}
      {...props}
    />,
  );
}

/** 上传的 `units.json` 内容。 */
async function uploadedPayload() {
  const call = importJobStorageUploadMock.mock.calls.find((args: unknown[]) =>
    String(args[0]).endsWith("/units.json"),
  ) as unknown as [string, Blob] | undefined;
  return JSON.parse(await call![1].text());
}

describe("DataImportTemplate", () => {
  beforeEach(() => {
    importJobStorageUploadMock.mockClear();
    routerMock.push.mockClear();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 202 })),
    );
  });

  it.each(specialStatusImportRows)(
    "功能关闭时阻止待报销或关联收入文件进入导入：%j",
    async (row) => {
      const actions = createImportJobActionMocks();
      analyzeImportFileMock.mockResolvedValue({
        ...makeAnalyzeImportFileResult(1),
        units: [makeIncomeExpenseUnit(row)],
      });
      renderTemplate({
        ...actions,
        transactionItemSpecialStatusEnabled: false,
      });
      selectFile();
      expect(
        await screen.findByText(importIncomeLinkErrorMessages.featureDisabled),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "开始导入" }),
      ).not.toBeInTheDocument();
      expect(actions.createJobAction).not.toHaveBeenCalled();
    },
  );

  it.each([false, true])("普通收支不受功能开关 %s 影响", async (enabled) => {
    analyzeImportFileMock.mockResolvedValue({
      ...makeAnalyzeImportFileResult(1),
      units: [makeIncomeExpenseUnit()],
    });
    renderTemplate({ transactionItemSpecialStatusEnabled: enabled });
    selectFile();
    expect(await screen.findByText("可以导入")).toBeInTheDocument();
  });

  it("功能开启时允许导入待报销支出", async () => {
    analyzeImportFileMock.mockResolvedValue({
      ...makeAnalyzeImportFileResult(1),
      units: [makeIncomeExpenseUnit({ pendingReimbursement: true })],
    });
    renderTemplate({ transactionItemSpecialStatusEnabled: true });
    selectFile();
    expect(await screen.findByText("可以导入")).toBeInTheDocument();
  });

  it("展示标题、返回入口与格式说明", () => {
    renderTemplate();

    expect(
      screen.getByRole("heading", { name: "数据导入" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "返回数据导入导出" }),
    ).toHaveAttribute("href", "/settings/data");
    expect(screen.getByText("查看文件格式要求")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "查看文件格式要求" }),
    ).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(screen.getByRole("button", { name: "查看文件格式要求" }));
    expect(screen.getAllByText("账户*")).toHaveLength(2);
    expect(screen.getByText("转出账户*")).toBeInTheDocument();
    expect(
      screen.getByText("「余额变更」表列名（*为必填）"),
    ).toBeInTheDocument();
  });

  it("说明「账户类型」列必填、可填写的值，并在各表列名中标为必填", () => {
    renderTemplate();
    fireEvent.click(screen.getByRole("button", { name: "查看文件格式要求" }));

    expect(
      screen.getByText(
        /「账户类型」列.*必填.*现金、银行卡、信用卡、电子钱包、其他/,
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText("账户类型*")).toHaveLength(2);
    expect(screen.getByText("转出账户类型*")).toBeInTheDocument();
    expect(screen.getByText("转入账户类型*")).toBeInTheDocument();
  });

  it("未选择文件时只展示选文件入口", () => {
    renderTemplate();
    expect(screen.getByText("尚未选择文件")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "开始导入" }),
    ).not.toBeInTheDocument();
  });

  it("选择文件后立即自动检查并展示文件名和重新选择", () => {
    analyzeImportFileMock.mockImplementation(() => new Promise(() => {}));
    renderTemplate();
    const file = selectFile("income.xlsx");
    expect(screen.getByText("income.xlsx")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "正在检查…" }),
    ).toBeInTheDocument();
    expect(screen.getByText("重新选择")).toBeInTheDocument();
    expect(analyzeImportFileMock).toHaveBeenCalledWith(file);
  });

  it("检查格式在浏览器端解析文件，解析异常时展示错误提示", async () => {
    analyzeImportFileMock.mockRejectedValue(new Error("out of memory"));
    const actions = createImportJobActionMocks();
    renderTemplate(actions);
    const file = selectFile();

    expect(
      await screen.findByText(
        dataImportErrorMessages[dataImportErrorCodes.validationFailed],
      ),
    ).toBeInTheDocument();
    expect(analyzeImportFileMock).toHaveBeenCalledWith(file);
    expect(actions.createJobAction).not.toHaveBeenCalled();
    expect(screen.getByLabelText("选择文件")).not.toBeDisabled();
  });

  it("校验通过时展示成功统计与开始导入按钮", async () => {
    mockValidationResult({
      ok: true,
      summary: {
        balanceAdjustmentCount: 1,
        incomeExpenseCount: 3,
        transferCount: 1,
      },
    });
    renderTemplate();
    selectFile();

    const title = await screen.findByText("可以导入");
    expect(title).toBeInTheDocument();
    expect(
      title.compareDocumentPosition(
        screen.getByRole("button", { name: "查看文件格式要求" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText(/收支 3 笔/)).toBeInTheDocument();
    expect(screen.getByText(/转账 1 笔/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "开始导入" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/余额变更 1 笔/)).toBeInTheDocument();
    expect(screen.queryByText(/暂不支持/)).not.toBeInTheDocument();
  });

  it("没有可导入记录时不展示开始导入按钮", async () => {
    analyzeImportFileMock.mockResolvedValue(makeAnalyzeImportFileResult(0));
    renderTemplate();
    selectFile();

    expect(await screen.findByText("没有需要导入的记录")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "开始导入" }),
    ).not.toBeInTheDocument();
  });

  it("开始导入后上传导入内容、开始后台任务并转到进度页", async () => {
    mockValidationResult({
      ok: true,
      summary: {
        balanceAdjustmentCount: 0,
        incomeExpenseCount: 1,
        transferCount: 0,
      },
    });
    const actions = createImportJobActionMocks("job-9");
    renderTemplate(actions);
    selectFile();
    fireEvent.click(await screen.findByRole("button", { name: "开始导入" }));

    await waitFor(() =>
      expect(routerMock.push).toHaveBeenCalledWith(
        "/settings/data/import/jobs/job-9",
      ),
    );
    expect(actions.createJobAction).toHaveBeenCalledWith({
      fileName: "data.xlsx",
      photoChunkCount: 0,
      source: "excel",
    });
    expect(importJobStorageUploadMock).toHaveBeenCalledWith(
      "user-1/job-9/units.json",
      expect.any(Blob),
      { contentType: "application/json" },
    );
    expect(actions.startJobAction).toHaveBeenCalledWith("job-9");
    expect(fetch).toHaveBeenCalledWith(
      "/api/import-jobs/job-9/run?ledgerId=ledger-1",
      expect.objectContaining({ method: "POST" }),
    );
    expect((await uploadedPayload()).units).toHaveLength(1);
  });

  it("开始失败后显示原因，重新选择与开始导入按钮恢复可用", async () => {
    mockValidationResult({
      ok: true,
      summary: {
        balanceAdjustmentCount: 0,
        incomeExpenseCount: 1,
        transferCount: 0,
      },
    });
    renderTemplate({
      startJobAction: vi.fn(async () => ({
        error: "这个账本有导入正在进行，请等它完成后再导入。",
      })),
    });
    selectFile();
    fireEvent.click(await screen.findByRole("button", { name: "开始导入" }));

    expect(
      await screen.findByText("这个账本有导入正在进行，请等它完成后再导入。"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("选择文件")).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "开始导入" })).not.toBeDisabled();
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it("校验未通过时展示每一条错误", async () => {
    mockValidationResult({
      issues: [
        {
          kind: "structural",
          message: importStructuralErrorMessages.workbookEmpty,
        },
        {
          column: "金额",
          kind: "row",
          message: incomeExpenseImportErrorMessages.amountInvalid,
          rowNumber: 3,
          sheet: "incomeExpense",
        },
      ],
      ok: false,
    });
    renderTemplate();
    selectFile();

    expect(await screen.findByText("有 2 处需要修改")).toBeInTheDocument();
    expect(
      screen.getByText(importStructuralErrorMessages.workbookEmpty),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        `第 3 行：${incomeExpenseImportErrorMessages.amountInvalid}`,
      ),
    ).toBeInTheDocument();
  });

  it("检查失败时合并同类行号且只展示前二十组", async () => {
    mockValidationResult({
      ok: false,
      issues: [
        ...[2, 3, 5].map((rowNumber) => ({
          kind: "row" as const,
          sheet: "incomeExpense" as const,
          column: "金额",
          rowNumber,
          message: "金额错误。",
        })),
        ...Array.from({ length: 21 }, (_, index) => ({
          kind: "structural" as const,
          message: `结构错误 ${index + 1}。`,
        })),
      ],
    });
    renderTemplate();
    selectFile();
    expect(await screen.findByText("有 22 处需要修改")).toBeInTheDocument();
    expect(screen.getByText("第 2、3、5 行：金额错误。")).toBeInTheDocument();
    expect(screen.getByText("还有 2 处")).toBeInTheDocument();
    expect(screen.queryByText("结构错误 21。")).not.toBeInTheDocument();
    expect(screen.getByText("data.xlsx")).toBeInTheDocument();
    expect(screen.getByText("重新选择")).toBeInTheDocument();
  });

  it("准备导入时保留文件名、禁止重新选择并提示需要停留", async () => {
    analyzeImportFileMock.mockResolvedValue(makeAnalyzeImportFileResult(1));
    renderTemplate({ createJobAction: () => new Promise(() => {}) });
    selectFile();
    fireEvent.click(await screen.findByRole("button", { name: "开始导入" }));
    expect(screen.getByText("data.xlsx")).toBeInTheDocument();
    expect(screen.getByLabelText("选择文件")).toBeDisabled();
    expect(
      await screen.findByRole("button", { name: "准备导入…" }),
    ).toBeDisabled();
    expect(
      screen.getByText("正在上传，完成后就可以离开这个页面"),
    ).toBeInTheDocument();
  });

  describe("持有人映射步骤", () => {
    const holderMembers = [{ displayName: "张三", userId: "user-1" }];

    async function checkFormatWithHolder(
      fromAccountHolder: string,
      props: Partial<Parameters<typeof DataImportTemplate>[0]> = {},
    ) {
      const actions = createImportJobActionMocks();
      const analyzed = makeAnalyzeImportFileResult(1, fromAccountHolder);
      analyzeImportFileMock.mockResolvedValue(analyzed);
      renderTemplate({ ...actions, holderMembers, ...props });
      selectFile();
      await screen.findByText("可以导入");
      return actions;
    }

    it("存在未匹配持有人时展示映射步骤并替换开始导入按钮", async () => {
      await checkFormatWithHolder("小明");

      expect(
        screen.getByRole("group", { name: "「小明」" }),
      ).toBeInTheDocument();
      expect(screen.getByText("涉及 1 条记录")).toBeInTheDocument();
      expect(
        screen.getByText("有 1 位持有人需要确认对应的成员"),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "开始导入" }),
      ).not.toBeInTheDocument();
    });

    it("持有人都能唯一匹配时跳过映射步骤", async () => {
      await checkFormatWithHolder("张三");

      expect(screen.queryByRole("group")).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "开始导入" }),
      ).toBeInTheDocument();
    });

    it("继续导入时把映射写进上传内容", async () => {
      await checkFormatWithHolder("小明");

      fireEvent.click(screen.getByRole("button", { name: "继续导入" }));

      await waitFor(() => expect(routerMock.push).toHaveBeenCalled());
      expect((await uploadedPayload()).holderMapping).toEqual({
        小明: { kind: "none" },
      });
    });

    it("管理员选择新建待邀请成员后继续导入，上传新建意图", async () => {
      const actions = await checkFormatWithHolder("小明", {
        canCreatePlaceholders: true,
        holderPlaceholders: [
          { displayName: "奶奶", id: "00000000-0000-4000-8000-000000000052" },
        ],
      });

      fireEvent.mouseDown(screen.getByRole("combobox"));
      fireEvent.click(
        screen.getByRole("option", { name: "新建待邀请成员「小明」" }),
      );
      expect(actions.createJobAction).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "继续导入" }));

      await waitFor(() => expect(routerMock.push).toHaveBeenCalled());
      expect((await uploadedPayload()).holderMapping).toEqual({
        小明: { displayName: "小明", kind: "newPlaceholder" },
      });
    });

    it("取消导入后回到选文件状态且不开始导入", async () => {
      const actions = await checkFormatWithHolder("小明");

      fireEvent.click(screen.getByRole("button", { name: "取消导入" }));

      expect(screen.queryByRole("group")).not.toBeInTheDocument();
      expect(screen.queryByText("可以导入")).not.toBeInTheDocument();
      expect(screen.getByText("data.xlsx")).toBeInTheDocument();
      expect(screen.getByLabelText("选择文件")).not.toBeDisabled();
      expect(actions.createJobAction).not.toHaveBeenCalled();
    });
  });
});
