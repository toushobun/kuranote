// @vitest-environment node
import ExcelJS from "exceljs";
import { execFileSync } from "node:child_process";
import { dataExportErrorMessages, type DataExport } from "internal/dataExport";
import { afterEach, describe, expect, it } from "vitest";
import { setI18nRuntime } from "i18n/translate";
import { enMessages } from "i18n/messages/en";
import {
  analyzeImportFile,
  importColumnsBySheetKind,
  importSheetKindLabels,
} from "internal/dataImport";
import {
  createDataExportFixture,
  createEmptyDataExport,
} from "test/mocks/dataExport";
import { buildDataExportWorkbook } from "./dataExportWorkbook";

async function loadWorkbook(data = createDataExportFixture()) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await buildDataExportWorkbook(data));
  return workbook;
}
function cell(sheet: ExcelJS.Worksheet, row: number, name: string) {
  const headers = sheet.getRow(1).values as string[];
  return sheet.getRow(row).getCell(headers.indexOf(name));
}

describe("dataExportWorkbook", () => {
  it("按原始明细导出多分类收支、真实记账人、分类层级和商家展示名", async () => {
    const sheet = (await loadWorkbook()).getWorksheet("收支")!;
    expect(sheet.rowCount).toBe(4);
    expect(cell(sheet, 2, "账单关联").value).toBe(1);
    expect(cell(sheet, 3, "账单关联").value).toBe(1);
    expect(cell(sheet, 2, "记账人").value).toBe("历史记账人");
    expect(cell(sheet, 2, "一级分类").value).toBe("饮食");
    expect(cell(sheet, 2, "二级分类").value).toBe("午餐");
    expect(cell(sheet, 3, "二级分类").value).toBe("");
    expect(cell(sheet, 2, "金额").value).toBe(123.45);
    expect(cell(sheet, 2, "交易类型").value).toBe("支出");
    expect(cell(sheet, 4, "交易类型").value).toBe("收入");
    expect(cell(sheet, 2, "商家").value).toBe("商家展示名");
    expect(cell(sheet, 2, "商家分类").value).toBe("餐饮、附近");
    expect(cell(sheet, 2, "备注").value).toBe("=原样备注");
    expect(cell(sheet, 2, "备注").type).toBe(ExcelJS.ValueType.String);
    const date = new Date("2026-09-19T01:02:03.000Z");
    const pad = (value: number) => String(value).padStart(2, "0");
    expect(cell(sheet, 2, "日期").value).toBe(
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
    );
  });

  it("转账按余额方向选择两端账户并分别应用持有人颜色", async () => {
    const workbook = await loadWorkbook();
    const transfer = workbook.getWorksheet("转账")!;
    expect(transfer.rowCount).toBe(2);
    expect(cell(transfer, 2, "转出账户").value).toBe("现金");
    expect(cell(transfer, 2, "转入账户").value).toBe("存款");
    expect(cell(transfer, 2, "金额").value).toBe(300);
    for (const name of ["转出账户", "转出账户持有人"])
      expect(cell(transfer, 2, name).font.color).toEqual({ argb: "FF3F9FF4" });
    for (const name of ["转入账户", "转入账户持有人"])
      expect(cell(transfer, 2, name).font.color).toEqual({ argb: "FFE5576C" });
    const normal = workbook.getWorksheet("收支")!;
    for (const name of ["账户", "账户持有人"])
      expect(cell(normal, 2, name).font.color).toEqual({ argb: "FF3F9FF4" });
  });

  it("跨币种转账导出到账金额并可导入往返，同币种到账金额留空", async () => {
    const data = createDataExportFixture();
    const transfer = data.records[1];
    if (transfer.type !== "transfer") throw new Error("测试数据不正确");

    transfer.items[1].amount = "300.00";
    transfer.items[1].balanceDelta = "-300.00";
    data.accounts[1].currency = "CNY";
    transfer.items[0].amount = "15.50";
    transfer.items[0].balanceDelta = "15.50";
    const sheet = (await loadWorkbook(data)).getWorksheet("转账")!;
    expect(cell(sheet, 2, "金额").value).toBe(300);
    expect(cell(sheet, 2, "到账金额").value).toBe(15.5);

    const { result, units } = await analyzeImportFile(
      new File([await buildDataExportWorkbook(data)], "export.xlsx"),
    );
    expect(result.ok).toBe(true);
    expect(units.find((unit) => unit.kind === "transfer")).toMatchObject({
      kind: "transfer",
      row: { amount: 300, targetAmount: 15.5 },
    });

    data.accounts[1].currency = "JPY";
    transfer.items[0].amount = "300.00";
    transfer.items[0].balanceDelta = "300.00";
    const sameSheet = (await loadWorkbook(data)).getWorksheet("转账")!;
    expect(cell(sameSheet, 2, "到账金额").value).toBe("");
  });

  it("余额变更保留正负金额，无持有人不设置字体颜色", async () => {
    const data = createDataExportFixture();
    const adjustment = data.records[2];
    if (adjustment.type !== "balance_adjustment")
      throw new Error("测试数据不正确");
    data.records.push({
      ...adjustment,
      id: "positive",
      items: [
        {
          ...adjustment.items[0],
          accountId: "cash",
          balanceDelta: "7.00",
        },
      ],
    });
    const sheet = (await loadWorkbook(data)).getWorksheet("余额变更")!;
    expect(sheet.rowCount).toBe(3);
    expect(cell(sheet, 2, "金额").value).toBe(-12.34);
    expect(cell(sheet, 3, "金额").value).toBe(7);
    expect(cell(sheet, 2, "账户持有人").value).toBe("");
    expect(cell(sheet, 2, "账户").font?.color).toBeUndefined();
    expect(cell(sheet, 3, "账户").font.color).toEqual({ argb: "FF3F9FF4" });
  });

  it.each(["123.45", "-67.89"])(
    "初始余额 %s 按普通余额变更导出并保留创建时间和固定备注",
    async (balanceDelta) => {
      const data = createDataExportFixture();
      const record = data.records[2];
      if (record.type !== "balance_adjustment")
        throw new Error("测试数据不正确");
      record.note = "初始余额";
      record.items[0].balanceDelta = balanceDelta;
      record.items[0].amount = String(Math.abs(Number(balanceDelta)));
      data.records = [record];
      const workbook = await loadWorkbook(data);
      const sheet = workbook.getWorksheet("余额变更")!;
      expect(sheet.rowCount).toBe(2);
      expect(cell(sheet, 2, "交易类型").value).toBe("余额变更");
      expect(cell(sheet, 2, "金额").value).toBe(Number(balanceDelta));
      expect(cell(sheet, 2, "备注").value).toBe("初始余额");
      expect(cell(sheet, 2, "记账人").value).toBe(record.recorderName);
      expect(cell(sheet, 2, "日期").value).toBe(
        cell((await loadWorkbook()).getWorksheet("余额变更")!, 2, "日期").value,
      );
      expect(workbook.getWorksheet("收支")!.rowCount).toBe(1);
      expect(workbook.getWorksheet("转账")!.rowCount).toBe(1);
    },
  );

  it("只含余额变更（含非零初始余额）的导出文件可直接导入，差值总和与导出前账户余额一致", async () => {
    const data = createDataExportFixture();
    const [, , adjustment] = data.records;
    const adjustmentOf = (
      id: string,
      accountId: string,
      balanceDelta: string,
      note: string,
    ) => ({
      ...adjustment,
      id,
      note,
      items: [
        {
          ...adjustment.items[0],
          accountId,
          amount: balanceDelta.replace("-", ""),
          balanceDelta,
        },
      ],
    });
    data.records = [
      adjustmentOf("initial", "cash", "1000", "初始余额"),
      adjustmentOf("plus", "cash", "7.00", "盘点"),
      adjustmentOf("minus", "cash", "-20.5", ""),
      adjustmentOf("no-holder", "none", "-12.34", ""),
    ];
    const file = new File([await buildDataExportWorkbook(data)], "export.xlsx");

    const { result, units } = await analyzeImportFile(file);

    expect(result).toMatchObject({
      ok: true,
      summary: {
        balanceAdjustmentCount: 4,
        incomeExpenseCount: 0,
        transferCount: 0,
      },
    });
    const balances = new Map<string, number>();
    for (const unit of units) {
      if (unit.kind !== "balanceAdjustment") throw new Error("意外的单元");
      const key = `${unit.row.accountName}/${unit.row.accountHolder}`;
      balances.set(key, (balances.get(key) ?? 0) + unit.row.amount);
    }
    expect(
      [...balances.values()].map((v) => Math.round(v * 100) / 100),
    ).toEqual([986.5, -12.34]);
    expect(units[0]).toMatchObject({
      row: { amount: 1000, note: "初始余额" },
    });
  });

  it("「收支」「转账」「余额变更」工作表都导出账户类型的中文标签（含「其他」），列名与导入模板一致", async () => {
    const workbook = await loadWorkbook();
    const transfer = workbook.getWorksheet("转账")!;
    expect(cell(workbook.getWorksheet("收支")!, 2, "账户类型").value).toBe(
      "现金",
    );
    expect(cell(transfer, 2, "转出账户类型").value).toBe("现金");
    expect(cell(transfer, 2, "转入账户类型").value).toBe("银行卡");
    expect(cell(workbook.getWorksheet("余额变更")!, 2, "账户类型").value).toBe(
      "其他",
    );
  });

  it.each([
    { categoryId: "lunch", type: "expense", label: "支出" },
    { categoryId: "salary", type: "income", label: "收入" },
  ])(
    "多账户$label分号格式往返保留账户、持有人、金额及顺序",
    async ({ categoryId, type, label }) => {
      const data = createDataExportFixture();
      const normal = data.records[0];
      if (normal.type !== "normal") throw new Error("测试数据不正确");
      normal.items = [
        { categoryId, amount: "50" },
        { categoryId, amount: "30" },
      ];
      normal.payments = [
        { accountId: "none", amount: "50" },
        { accountId: "bank", amount: "30" },
      ];
      data.accounts[2].currency = "JPY";
      data.records = [normal];
      const workbook = await loadWorkbook(data);
      expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
        "收支",
        "转账",
        "余额变更",
      ]);
      const sheet = workbook.getWorksheet("收支")!;
      expect(cell(sheet, 2, "账户").value).toBe("公共账户；存款");
      expect(cell(sheet, 2, "账户持有人").value).toBe("；小红");
      expect(cell(sheet, 2, "付款金额").value).toBe("50；30");
      expect(cell(sheet, 2, "交易类型").value).toBe(label);
      for (const name of [
        "账户",
        "账户持有人",
        "账户币种",
        "账户类型",
        "付款金额",
      ])
        expect(cell(sheet, 3, name).value).toBe("-");
      const { result, units } = await analyzeImportFile(
        new File([await buildDataExportWorkbook(data)], "export.xlsx"),
      );
      expect(result.ok).toBe(true);
      expect(units).toHaveLength(1);
      expect(units[0]).toMatchObject({
        group: {
          rowNumbers: [2, 3],
          items: [
            {
              payments: [
                {
                  accountName: "公共账户",
                  accountHolder: null,
                  amount: "50",
                  accountType: "other",
                },
                {
                  accountName: "存款",
                  accountHolder: "小红",
                  amount: "30",
                  accountType: "bank",
                },
              ],
            },
            { amount: 30, transactionType: type },
          ],
        },
      });
    },
  );

  it("单账户收支混合记录真实往返仍为一笔且没有付款金额列", async () => {
    const data = createDataExportFixture();
    const sheet = (await loadWorkbook(data)).getWorksheet("收支")!;
    expect(sheet.getRow(1).values).not.toContain("付款金额");
    const { result, units } = await analyzeImportFile(
      new File([await buildDataExportWorkbook(data)], "export.xlsx"),
    );
    expect(result.ok).toBe(true);
    const normal = units.find((unit) => unit.kind === "incomeExpense");
    expect(normal).toMatchObject({ group: { rowNumbers: [2, 3, 4] } });
    if (normal?.kind !== "incomeExpense") throw new Error("意外的单元");
    expect(normal.group.items.map((item) => item.transactionType)).toEqual([
      "expense",
      "expense",
      "income",
    ]);
    expect(normal.group.items[0].payments).toMatchObject([
      { accountName: "现金", accountHolder: "小明", amount: null },
    ]);
  });

  describe.each([false, true])("收支分号检查（多账户=%s）", (multi) => {
    it.each([
      ["账户名称", ";"],
      ["账户名称", "；"],
      ["持有人名称", ";"],
      ["持有人名称", "；"],
    ])("%s 包含分号 %s 时拒绝导出并提示", async (field, separator) => {
      const data = createDataExportFixture();
      const normal = data.records[0];
      if (normal.type !== "normal") throw new Error("测试数据不正确");
      data.records = [normal];
      if (multi) normal.payments.push({ accountId: "bank", amount: "0" });
      // 多账户检查第二个账户，避免只校验首个账户而漏报。
      const account = data.accounts[multi ? 1 : 0];
      if (field === "账户名称") account.name += `${separator}别名`;
      else account.holder!.name += `${separator}别名`;
      await expect(buildDataExportWorkbook(data)).rejects.toMatchObject({
        code: "data_export_account_separator",
        message: dataExportErrorMessages.accountSeparator,
      });
    });
  });

  it.each([";", "；"])(
    "转账和余额变更账户名包含分号 %s 时仍正常导出并保留名称",
    async (separator) => {
      const data = createDataExportFixture();
      data.records = data.records.filter((record) => record.type !== "normal");
      for (const account of data.accounts) account.name += `${separator}别名`;
      const workbook = await loadWorkbook(data);
      const transfer = workbook.getWorksheet("转账")!;
      expect(cell(transfer, 2, "转出账户").value).toBe(data.accounts[0].name);
      expect(cell(transfer, 2, "转入账户").value).toBe(data.accounts[1].name);
      expect(cell(workbook.getWorksheet("余额变更")!, 2, "账户").value).toBe(
        data.accounts[2].name,
      );
      const { result, units } = await analyzeImportFile(
        new File([await buildDataExportWorkbook(data)], "export.xlsx"),
      );
      expect(result.ok).toBe(true);
      expect(units).toMatchObject([
        {
          kind: "transfer",
          row: {
            fromAccountName: data.accounts[0].name,
            toAccountName: data.accounts[1].name,
          },
        },
        {
          kind: "balanceAdjustment",
          row: { accountName: data.accounts[2].name },
        },
      ]);
    },
  );

  it("引用缺失或转账方向无法判定时拒绝导出，而不是写出错误或空白数据", async () => {
    const broken = (
      mutate: (data: ReturnType<typeof createDataExportFixture>) => void,
    ) => {
      const data = createDataExportFixture();
      mutate(data);
      return buildDataExportWorkbook(data);
    };
    const error = { code: "data_export_incomplete" };
    await expect(
      broken((d) => {
        d.categories = [];
      }),
    ).rejects.toMatchObject(error);
    await expect(
      broken((d) => {
        d.categories = d.categories.filter((c) => c.id !== "food");
      }),
    ).rejects.toMatchObject(error);
    await expect(
      broken((d) => {
        d.accounts = d.accounts.filter((a) => a.id !== "cash");
      }),
    ).rejects.toMatchObject(error);
    await expect(
      broken((d) => {
        const transfer = d.records[1];
        if (transfer.type !== "transfer") throw new Error("测试数据不正确");
        transfer.items[0].balanceDelta = "0";
      }),
    ).rejects.toMatchObject(error);
    await expect(
      broken((d) => {
        const transfer = d.records[1];
        if (transfer.type !== "transfer") throw new Error("测试数据不正确");
        transfer.items = [];
      }),
    ).rejects.toMatchObject(error);
    await expect(
      broken((d) => {
        const normal = d.records[0];
        if (normal.type !== "normal") throw new Error("测试数据不正确");
        normal.payments = [];
      }),
    ).rejects.toMatchObject(error);
  });

  it("带照片的 Excel 原样重新解析后，记录数和照片顺序不变", async () => {
    const data = createDataExportFixture();
    data.photos = [
      {
        recordId: "normal",
        sortOrder: 1,
        fullUrl: "https://example.com/b.jpg",
      },
      {
        recordId: "normal",
        sortOrder: 0,
        fullUrl: "https://example.com/a.jpg",
      },
    ];
    const output = await buildDataExportWorkbook(data, {
      downloadPhoto: async (url) =>
        new Uint8Array([
          0xff,
          0xd8,
          0xff,
          url.endsWith("/a.jpg") ? 0x61 : 0x62,
          0xff,
          0xd9,
        ]),
    });
    const { result, units, photosByRow } = await analyzeImportFile(
      new File([output], "photos.xlsx"),
    );
    expect(result.ok).toBe(true);
    const record = units.find((unit) => unit.kind === "incomeExpense");
    if (record?.kind !== "incomeExpense") throw new Error("没有收支记录");
    expect(record.group.rowNumbers).toEqual([2, 3, 4]);
    expect(photosByRow?.get(2)?.map((photo) => photo.bytes[3])).toEqual([
      0x61, 0x62,
    ]);
    expect(photosByRow?.has(3)).toBe(false);
  });

  it("照片按排序写在首行，使用双单元格锚点且不在后续明细重复", async () => {
    const data = createDataExportFixture();
    data.photos = [
      {
        recordId: "normal",
        sortOrder: 2,
        fullUrl: "https://example.com/c.jpg",
      },
      {
        recordId: "normal",
        sortOrder: 0,
        fullUrl: "https://example.com/a.jpg",
      },
      {
        recordId: "normal",
        sortOrder: 1,
        fullUrl: "https://example.com/b.jpg",
      },
    ];
    const downloads: string[] = [];
    const progress: string[] = [];
    const buffer = await buildDataExportWorkbook(data, {
      downloadPhoto: async (url) => {
        downloads.push(url);
        return new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
      },
      onPhotoProgress: (done, total) => progress.push(`${done}/${total}`),
    });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet("收支")!;
    const columns = sheet.getRow(1).values as string[];
    expect(columns.slice(-5)).toEqual([
      "照片1",
      "照片2",
      "照片3",
      "照片4",
      "照片5",
    ]);
    expect(sheet.getColumn(columns.indexOf("照片1")).width).toBe(12);
    expect(sheet.getColumn(columns.indexOf("照片5")).width).toBe(12);
    expect(sheet.getColumn(columns.indexOf("金额")).width).toBe(22);
    expect(sheet.getRow(2).height).toBe(90);
    const images = sheet.getImages();
    expect(images).toHaveLength(3);
    for (const [index, item] of images.entries()) {
      expect(
        (item.range as typeof item.range & { editAs?: string }).editAs,
      ).toBe("twoCell");
      expect(item.range.tl.nativeRow).toBe(1);
      expect(item.range.tl.nativeCol).toBe(
        columns.indexOf(`照片${index + 1}`) - 1,
      );
      expect(item.range.tl.nativeColOff).toBe(0);
      expect(item.range.tl.nativeRowOff).toBe(0);
    }
    expect(downloads).toEqual([
      "https://example.com/a.jpg",
      "https://example.com/b.jpg",
      "https://example.com/c.jpg",
    ]);
    expect(progress.at(-1)).toBe("3/3");
    expect(sheet.getRow(3).height).toBeUndefined();
  });

  it("导出照片不存在时与原导出一样不额外增加列", async () => {
    const data = createDataExportFixture();
    data.photos = [];
    const sheet = (await loadWorkbook(data)).getWorksheet("收支")!;
    expect(
      (sheet.getRow(1).values as string[]).some((name) =>
        /^照片[1-5]$/.test(name),
      ),
    ).toBe(false);
    expect(sheet.getImages()).toHaveLength(0);
  });

  it("任意照片下载失败时拒绝生成不完整文件", async () => {
    const data = createDataExportFixture();
    data.photos = [
      {
        recordId: "normal",
        sortOrder: 0,
        fullUrl: "https://example.com/a.jpg",
      },
    ];
    await expect(
      buildDataExportWorkbook(data, {
        downloadPhoto: async () => {
          throw new Error("network failure");
        },
      }),
    ).rejects.toThrow("network failure");
  });

  it("并行下载失败后停止后续任务，且在途照片不能重新触发进度", async () => {
    const data = createDataExportFixture();
    data.photos = Array.from({ length: 5 }, (_, index) => ({
      recordId: "normal",
      sortOrder: index,
      fullUrl: `https://example.com/${index}.jpg`,
    }));
    let releaseSlow!: (bytes: Uint8Array) => void;
    const slowDownload = new Promise<Uint8Array>((resolve) => {
      releaseSlow = resolve;
    });
    const requested: string[] = [];
    const progress: string[] = [];
    const exportPromise = buildDataExportWorkbook(data, {
      downloadPhoto: (url) => {
        requested.push(url);
        return url.endsWith("/0.jpg")
          ? Promise.reject(new Error("network failure"))
          : slowDownload;
      },
      onPhotoProgress: (done, total) => progress.push(`${done}/${total}`),
    });
    await expect(exportPromise).rejects.toThrow("network failure");
    releaseSlow(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]));
    await Promise.resolve();
    await Promise.resolve();
    expect(requested).toHaveLength(4);
    expect(progress).toEqual(["0/5"]);
  });

  it("空账本也生成三个工作表，列名顺序复用导入定义且表头加粗填绿", async () => {
    const workbook = await loadWorkbook(createEmptyDataExport());
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
      "收支",
      "转账",
      "余额变更",
    ]);
    for (const kind of [
      "incomeExpense",
      "transfer",
      "balanceAdjustment",
    ] as const) {
      const sheet = workbook.getWorksheet(importSheetKindLabels[kind])!;
      expect(sheet.rowCount).toBe(1);
      expect((sheet.getRow(1).values as string[]).slice(1)).toEqual(
        importColumnsBySheetKind[kind]
          .filter((column) => column.name !== "付款金额")
          .map((column) => column.name),
      );
      sheet.getRow(1).eachCell((header) => {
        expect(header.font.bold).toBe(true);
        expect(header.fill).toMatchObject({
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF92D050" },
        });
      });
    }
  });
});

/** 需本地 Supabase seed；所有写入都在事务内回滚，不修改开发数据。 */
describe.runIf(process.env.KURANOTE_DB_ROUNDTRIP === "1")(
  "dataExportWorkbook 数据库往返",
  () => {
    const ledgerId = "00000000-0000-4000-8000-000000000032";
    const accountId = "00000000-0000-4000-8000-000000000043";
    const merchantId = "00000000-0000-4000-8000-000000001001";
    const expenseCategoryId = "00000000-0000-4000-8000-000000005021";
    const incomeCategoryId = "00000000-0000-4000-8000-000000005002";

    function databaseSql(sql: string): string {
      return execFileSync(
        "docker",
        [
          "exec",
          "-i",
          "supabase_db_kuranote",
          "psql",
          "-X",
          "-qAt",
          "-v",
          "ON_ERROR_STOP=1",
          "-U",
          "postgres",
          "-d",
          "postgres",
        ],
        {
          input: `begin;
        set local role authenticated;
        do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000031","role":"authenticated"}', true); end $$;
        ${sql}
        rollback;`,
          encoding: "utf8",
        },
      ).trim();
    }

    function createRecordSql(
      items: { amount: number; categoryId: string | undefined }[],
    ) {
      return `create temp table roundtrip_record as select public.create_transaction('${ledgerId}', 'expense', '2099-05-01T00:00:00Z', '${JSON.stringify(items)}'::jsonb, '[{"accountId":"${accountId}","amount":null}]'::jsonb, '${merchantId}', '#921 往返') as id;`;
    }

    it.each([false, true])(
      "真实 RPC 记录经 XLSX 导出导入仍为一笔且付款余额一致（混合=%s）",
      async (mixed) => {
        const sourceItems = [
          { categoryId: expenseCategoryId, amount: 100 },
          ...(mixed ? [{ categoryId: incomeCategoryId, amount: 30 }] : []),
        ];
        const source = JSON.parse(
          databaseSql(`
      ${createRecordSql(sourceItems)}
      select jsonb_build_object(
        'accounts', (select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'currency', currency, 'type', type, 'holder', null)) from public.account where id = '${accountId}'),
        'categories', (select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'parent_id', parent_id, 'type', type)) from public.category where ledger_id = '${ledgerId}'),
        'merchants', (select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'tagNames', '[]'::jsonb)) from public.merchant where id = '${merchantId}'),
        'records', (select jsonb_agg(jsonb_build_object('id', r.id, 'type', r.type, 'transactionAt', r.transaction_at, 'recorderName', '往返测试', 'note', r.note, 'merchantId', r.merchant_id,
          'items', (select jsonb_agg(jsonb_build_object('categoryId', category_id, 'amount', amount::text) order by sort_order) from public.transaction_item where transaction_record_id = r.id),
          'payments', (select jsonb_agg(jsonb_build_object('accountId', account_id, 'amount', amount::text) order by sort_order) from public.transaction_payment where transaction_record_id = r.id))) from public.transaction_record r join roundtrip_record t on t.id = r.id)
      );
    `),
        ) as DataExport;
        const { result, units } = await analyzeImportFile(
          new File([await buildDataExportWorkbook(source)], "roundtrip.xlsx"),
        );
        expect(result.ok).toBe(true);
        expect(units).toHaveLength(1);
        const unit = units[0];
        if (unit.kind !== "incomeExpense") throw new Error("意外的单元");
        expect(unit.group.items).toHaveLength(sourceItems.length);
        const importedItems = unit.group.items.map((item) => ({
          amount: item.amount,
          categoryId: source.categories.find(
            (category) =>
              category.type === item.transactionType &&
              category.parent_id !== null &&
              category.name === item.childCategoryName,
          )?.id,
        }));
        expect(importedItems).toEqual(sourceItems);
        const payment = unit.group.items[0].payments[0];
        expect(payment).toMatchObject({
          accountName: source.accounts[0].name,
          amount: null,
        });
        const net = mixed ? -70 : -100;
        const restored = JSON.parse(
          databaseSql(`
      create temp table roundtrip_balance as select current_balance from public.account where id = '${accountId}';
      ${createRecordSql(importedItems)}
      select jsonb_build_object('records', (select count(*) from public.transaction_record where id = (select id from roundtrip_record)),
        'items', (select count(*) from public.transaction_item where transaction_record_id = (select id from roundtrip_record)),
        'delta', (select current_balance - (select current_balance from roundtrip_balance) from public.account where id = '${accountId}'),
        'paymentDelta', (select balance_delta from public.transaction_payment where transaction_record_id = (select id from roundtrip_record)));
    `),
        );
        expect(restored).toEqual({
          records: 1,
          items: sourceItems.length,
          delta: net,
          paymentDelta: net,
        });
      },
    );
  },
);

it("退款报销导出行号与待报销状态可由 Excel 原样解析往返", async () => {
  const data = createDataExportFixture();
  const normal = data.records[0];
  if (normal.type !== "normal") throw new Error("测试数据不正确");
  normal.items = [
    { id: "other", categoryId: "lunch", amount: "20" },
    {
      id: "target",
      categoryId: "lunch",
      amount: "100",
      pendingReimbursement: true,
    },
  ];
  normal.payments = [{ accountId: "cash", amount: "120" }];
  data.categories.push(
    { id: "special", name: "特殊收入", parent_id: null, type: "income" },
    { id: "refund", name: "退款", parent_id: "special", type: "income" },
    {
      id: "reimbursement",
      name: "报销",
      parent_id: "special",
      type: "income",
    },
  );
  data.records = [
    {
      ...normal,
      id: "refund-record",
      items: [
        {
          categoryId: "refund",
          amount: "40",
          originalExpenseItemId: "target",
        },
      ],
      payments: [{ accountId: "cash", amount: "40" }],
    },
    {
      ...normal,
      id: "reimbursement-record",
      items: [
        {
          categoryId: "reimbursement",
          amount: "200",
          originalExpenseItemId: "target",
        },
      ],
      payments: [{ accountId: "none", amount: "200" }],
    },
    normal,
  ];
  const sheet = (await loadWorkbook(data)).getWorksheet("收支")!;
  expect(cell(sheet, 2, "原支出行").value).toBe(5);
  expect(cell(sheet, 3, "原支出行").value).toBe(5);
  expect(cell(sheet, 5, "待报销").value).toBe("是");
  const { result, units } = await analyzeImportFile(
    new File([await buildDataExportWorkbook(data)], "export.xlsx"),
  );
  expect(result.ok).toBe(true);
  expect(units).toMatchObject([
    {
      group: {
        items: [
          { amount: 20 },
          { amount: 100, pendingReimbursement: true, isLinkTarget: true },
        ],
      },
    },
    { group: { items: [{ amount: 40, originalExpenseRow: 5 }] } },
    { group: { items: [{ amount: 200, originalExpenseRow: 5 }] } },
  ]);
});

describe("英语界面导出（#1148）", () => {
  afterEach(() => {
    delete (globalThis as Record<symbol, unknown>)[
      Symbol.for("kuranote.i18n.runtime")
    ];
  });

  it("工作表名、列名、固定取值用英语，文件仍能原样导入", async () => {
    setI18nRuntime({ getLocale: () => "en", getMessages: () => enMessages });
    const data = createDataExportFixture();
    const workbook = await loadWorkbook(data);
    const sheet = workbook.getWorksheet("Income & Expense")!;

    expect(sheet.getRow(1).values).toContain("Merchant");
    expect(cell(sheet, 2, "Type").value).toBe("Expense");
    expect(workbook.getWorksheet("Transfers")).toBeDefined();

    const { result, units } = await analyzeImportFile(
      new File([await buildDataExportWorkbook(data)], "export.xlsx"),
    );
    expect(result.ok).toBe(true);
    const normal = units.find((unit) => unit.kind === "incomeExpense");
    if (normal?.kind !== "incomeExpense") throw new Error("意外的单元");
    expect(normal.group.items.map((item) => item.transactionType)).toEqual([
      "expense",
      "expense",
      "income",
    ]);
  });
});
