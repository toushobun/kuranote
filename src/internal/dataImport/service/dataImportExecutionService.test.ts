import { createDataExportFixture } from "test/mocks/dataExport";
import { makeBalanceAdjustmentTable } from "test/mocks/dataImport";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AccountImportService } from "internal/account";
import type {
  CategoryImportEntry,
  CategoryImportService,
} from "internal/category";
import type { ParsedTable } from "internal/dataImport/entity/parsedTable";
import { dataImportExecutionErrorMessages } from "internal/dataImport/errors";
import {
  incomeExpenseColumns,
  transferColumns,
  type ImportHolderMapping,
} from "internal/dataImport/schema";
import { createDataImportExecutionService } from "internal/dataImport/service/dataImportExecutionService";
import { analyzeImportFile } from "internal/dataImport/util/analyzeImportFile";
import { analyzeImportWorkbook } from "internal/dataImport/util/validateImportWorkbook";
import {
  ledgerPlaceholderMemberErrorMessages,
  type LedgerPlaceholderImportService,
} from "internal/ledger";
import type {
  MerchantImportEntry,
  MerchantImportService,
  MerchantImportTag,
} from "internal/merchant";
import {
  AuthorizationError,
  ConflictError,
  RepositoryError,
} from "internal/shared/errors/appError";
import type { Logger } from "internal/shared/logging/logger";
import type { TransactionImportService } from "internal/transaction";
import {
  transactionErrorCodes,
  transactionPaymentMessages,
} from "internal/transaction/errors";
import { createSupabaseTransactionRepository } from "internal/transaction/repository/transactionRepository";
import { createTransactionImportService } from "internal/transaction/service/transactionImportService";
import { createTransactionService } from "internal/transaction/service/transactionService";
import { createSupabaseMock } from "test/supabaseMock";
import { buildDataExportWorkbook } from "utils/dataExportWorkbook";

async function executeUnits(
  dependencies: ReturnType<typeof createDependencies>,
  units: ReturnType<typeof unitsOf>,
) {
  return createDataImportExecutionService(dependencies).executeBatch({
    ledgerId: "ledger-1",
    userId: "user-1",
    timeZoneOffsetMinutes: 0,
    units,
  });
}

function unitsOf(tables: ParsedTable[]) {
  return analyzeImportWorkbook(tables).units;
}

function tableRow(
  headers: string[],
  rowNumber: number,
  values: Record<string, string>,
) {
  return {
    cells: headers.map((header) => values[header] ?? ""),
    rowNumber,
  };
}

function incomeTable(rows: Array<Record<string, string>>): ParsedTable {
  const headers = incomeExpenseColumns.map((column) => column.name);
  return {
    headerRow: headers,
    rows: rows.map((row, index) => tableRow(headers, index + 2, row)),
    sourceName: "收支",
  };
}

function transferTable(rows: Array<Record<string, string>>): ParsedTable {
  const headers = transferColumns.map((column) => column.name);
  return {
    headerRow: headers,
    rows: rows.map((row, index) =>
      tableRow(headers, index + 2, {
        转出账户类型: "现金",
        转入账户类型: "现金",
        ...row,
      }),
    ),
    sourceName: "转账",
  };
}

function incomeRow(overrides: Record<string, string> = {}) {
  return {
    日期: "2026-09-17 10:00:00",
    商家分类: "超市",
    商家: "业务超市",
    交易类型: "支出",
    一级分类: "餐饮",
    二级分类: "食材",
    账户: "钱包",
    账户持有人: "淞文",
    账户币种: "JPY",
    账户类型: "现金",
    金额: "1200",
    备注: "测试",
    ...overrides,
  };
}

const placeholderId = "00000000-0000-4000-8000-000000000051";

function member(userId: string) {
  return { kind: "member", userId } as const;
}

const none = { kind: "none" } as const;

function createDependencies() {
  const accountImportService: AccountImportService = {
    createAccount: vi.fn(async ({ name }) => ({
      accountId: `account-${name}`,
    })),
    loadContext: vi.fn(async () => ({
      accounts: [],
      holders: [{ displayName: "淞文", userId: "user-1" }],
    })),
  };
  const categoryImportService: CategoryImportService = {
    createCategory: vi.fn(async ({ name, parentId }) => ({
      categoryId: `${parentId ?? "root"}-${name}`,
    })),
    listCategories: vi.fn(async () => []),
  };
  const merchantImportService: MerchantImportService = {
    addAliases: vi.fn(async () => undefined),
    addPresetMerchant: vi.fn(async () => null),
    addTag: vi.fn(async () => undefined),
    createMerchant: vi.fn(async ({ name }) => ({
      merchantId: `merchant-${name}`,
    })),
    createTag: vi.fn(async ({ name }) => ({ tagId: `tag-${name}` })),
    loadContext: vi.fn(async () => ({ merchants: [], tags: [] })),
  };
  const transactionImportService: TransactionImportService = {
    createBalanceAdjustment: vi.fn(async () => ({ recordId: "record-1" })),
    createNormal: vi.fn(async () => ({ recordId: "record-1" })),
    createTransfer: vi.fn(async () => ({ recordId: "record-1" })),
  };
  const ledgerPlaceholderImportService: LedgerPlaceholderImportService = {
    ensureForImport: vi.fn(
      async ({ displayNames }: { displayNames: string[] }) =>
        new Map(displayNames.map((name) => [name, `new-${name}`])),
    ),
    listUnclaimed: vi.fn(async () => [
      { displayName: "奶奶", id: placeholderId },
    ]),
  };
  const logger: Logger = {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  };

  return {
    accountImportService,
    categoryImportService,
    ledgerPlaceholderImportService,
    logger,
    merchantImportService,
    transactionImportService,
  };
}

/** 整批被拒绝时不得发生任何写入（包括待邀请成员的批量确保）。 */
function expectNoWrites(dependencies: ReturnType<typeof createDependencies>) {
  for (const write of [
    dependencies.ledgerPlaceholderImportService.ensureForImport,
    dependencies.accountImportService.createAccount,
    dependencies.categoryImportService.createCategory,
    dependencies.merchantImportService.createTag,
    dependencies.merchantImportService.createMerchant,
    dependencies.transactionImportService.createNormal,
    dependencies.transactionImportService.createTransfer,
    dependencies.transactionImportService.createBalanceAdjustment,
  ]) {
    expect(write).not.toHaveBeenCalled();
  }
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("DataImportExecutionService", () => {
  it("导入创建普通记录时将照片 ID 按原顺序交给事务 RPC", async () => {
    const units = unitsOf([incomeTable([incomeRow()])]);
    const unit = units[0];
    if (unit.kind !== "incomeExpense") throw new Error("测试数据错误");
    const ids = [
      "00000000-0000-4000-8000-000000000091",
      "00000000-0000-4000-8000-000000000092",
    ];
    unit.group.attachmentIds = ids;
    const deps = createDependencies();
    const result = await executeUnits(deps, units);
    expect(result.successCount).toBe(1);
    expect(deps.transactionImportService.createNormal).toHaveBeenCalledWith(
      expect.objectContaining({ attachmentIds: ids }),
    );
  });

  it.each([null, "user-1"])(
    "同名同持有人 %s 的账户按币种匹配收支与转账",
    async (holderUserId) => {
      const holderName = holderUserId ? "淞文" : "";
      const units = unitsOf([
        incomeTable([incomeRow({ 账户持有人: holderName })]),
        transferTable([
          {
            交易类型: "转账",
            日期: "2026-09-17 10:00:00",
            转出账户: "钱包",
            转出账户币种: "JPY",
            转出账户持有人: holderName,
            转入账户: "银行卡",
            转入账户币种: "JPY",
            转入账户持有人: holderName,
            金额: "100",
          },
        ]),
      ]);
      const dependencies = createDependencies();
      vi.mocked(
        dependencies.accountImportService.loadContext,
      ).mockResolvedValue({
        accounts: ["钱包", "银行卡"].flatMap((name) =>
          ["USD", "JPY"].map((currency) => ({
            currency,
            isArchived: false,
            holder: holderUserId
              ? { kind: "member" as const, userId: holderUserId }
              : null,
            id: `${name}-${currency}`,
            name,
            type: "cash" as const,
          })),
        ),
        holders: [{ displayName: "淞文", userId: "user-1" }],
      });
      const result = await createDataImportExecutionService(
        dependencies,
      ).executeBatch({
        ledgerId: "ledger-1",
        units,
        timeZoneOffsetMinutes: -540,
        userId: "user-1",
      });
      expect(result.successCount).toBe(2);
      expect(
        dependencies.accountImportService.createAccount,
      ).not.toHaveBeenCalled();
      expect(
        dependencies.transactionImportService.createNormal,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          payments: [{ accountId: "钱包-JPY", amount: null }],
        }),
      );
      expect(
        dependencies.transactionImportService.createTransfer,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: "钱包-JPY",
          transferTargetAccountId: "银行卡-JPY",
        }),
      );
    },
  );

  it.each([false, true])(
    "币种匹配不存在时创建、同币种仍有歧义时拒绝：%s",
    async (ambiguous) => {
      const units = unitsOf([
        incomeTable([incomeRow(), incomeRow({ 商家: "另一个商家" })]),
      ]);
      const dependencies = createDependencies();
      vi.mocked(
        dependencies.accountImportService.loadContext,
      ).mockResolvedValue({
        accounts: ["account-1", "account-2"].map((id) => ({
          currency: ambiguous ? "JPY" : "USD",
          isArchived: false,
          holder: { kind: "member", userId: "user-1" },
          id,
          name: "钱包",
          type: "cash",
        })),
        holders: [{ displayName: "淞文", userId: "user-1" }],
      });
      const result = await createDataImportExecutionService(
        dependencies,
      ).executeBatch({
        ledgerId: "ledger-1",
        units,
        timeZoneOffsetMinutes: -540,
        userId: "user-1",
      });
      expect(result.failureCount).toBe(ambiguous ? 2 : 0);
      expect(
        dependencies.transactionImportService.createNormal,
      ).toHaveBeenCalledTimes(ambiguous ? 0 : 2);
      expect(
        dependencies.accountImportService.createAccount,
      ).toHaveBeenCalledTimes(ambiguous ? 0 : 1);
      if (!ambiguous) {
        expect(
          dependencies.accountImportService.createAccount,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            currency: "JPY",
            holder: { kind: "member", userId: "user-1" },
            name: "钱包",
          }),
        );
      }
    },
  );

  describe("账户名称不区分大小写", () => {
    const cashAccount = {
      currency: "JPY",
      holder: null,
      id: "cash-1",
      isArchived: false,
      name: "Cash",
      type: "cash" as const,
    };

    function executeRows(
      rows: Array<Record<string, string>>,
      accounts: Array<typeof cashAccount>,
    ) {
      const dependencies = createDependencies();
      vi.mocked(
        dependencies.accountImportService.loadContext,
      ).mockResolvedValue({
        accounts,
        holders: [{ displayName: "淞文", userId: "user-1" }],
      });
      const result = createDataImportExecutionService(
        dependencies,
      ).executeBatch({
        ledgerId: "ledger-1",
        units: unitsOf([
          incomeTable(rows.map((row) => incomeRow({ 账户持有人: "", ...row }))),
        ]),
        timeZoneOffsetMinutes: 0,
        userId: "user-1",
      });
      return { dependencies, result };
    }

    it("名称只差大小写时复用已有账户，不新建账户", async () => {
      const { dependencies, result } = executeRows(
        [{ 账户: "cash" }],
        [cashAccount],
      );

      expect((await result).successCount).toBe(1);
      expect(
        dependencies.accountImportService.createAccount,
      ).not.toHaveBeenCalled();
      expect(
        dependencies.transactionImportService.createNormal,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          payments: [{ accountId: "cash-1", amount: null }],
        }),
      );
    });

    it("同一批次内只差大小写的新账户只创建一次，并使用首次出现的写法", async () => {
      const { dependencies, result } = executeRows(
        [{ 账户: "Wallet" }, { 账户: "wallet", 商家: "另一个商家" }],
        [],
      );

      expect((await result).successCount).toBe(2);
      expect(
        dependencies.accountImportService.createAccount,
      ).toHaveBeenCalledOnce();
      expect(
        dependencies.accountImportService.createAccount,
      ).toHaveBeenCalledWith(expect.objectContaining({ name: "Wallet" }));
      const createNormal = vi.mocked(
        dependencies.transactionImportService.createNormal,
      );
      expect(createNormal).toHaveBeenCalledTimes(2);
      for (const [input] of createNormal.mock.calls) {
        expect(input).toMatchObject({
          payments: [{ accountId: "account-Wallet", amount: null }],
        });
      }
    });

    it.each([
      ["账户类型", { 账户类型: "银行卡" }],
      ["币种", { 账户币种: "USD" }],
      ["持有人", { 账户持有人: "淞文" }],
    ])(
      "名称只差大小写但%s不同时视为不同账户",
      async (_label, overrides: Record<string, string>) => {
        const { dependencies, result } = executeRows(
          [{ 账户: "cash", ...overrides }],
          [cashAccount],
        );

        expect((await result).successCount).toBe(1);
        expect(
          dependencies.accountImportService.createAccount,
        ).toHaveBeenCalledWith(expect.objectContaining({ name: "cash" }));
        expect(
          dependencies.transactionImportService.createNormal,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            payments: [{ accountId: "account-cash", amount: null }],
          }),
        );
      },
    );
  });

  describe("分类、商家、商家分类名称不区分大小写", () => {
    function executeRows(
      rows: Array<Record<string, string>>,
      context: {
        categories?: CategoryImportEntry[];
        merchants?: MerchantImportEntry[];
        /** 对上预设商家时 addPresetMerchant 返回的商家。 */
        preset?: { merchant: MerchantImportEntry; tags: MerchantImportTag[] };
        tags?: MerchantImportTag[];
      } = {},
    ) {
      const dependencies = createDependencies();
      if (context.preset)
        vi.mocked(
          dependencies.merchantImportService.addPresetMerchant,
        ).mockResolvedValue(context.preset);
      vi.mocked(
        dependencies.categoryImportService.listCategories,
      ).mockResolvedValue(context.categories ?? []);
      vi.mocked(
        dependencies.merchantImportService.loadContext,
      ).mockResolvedValue({
        merchants: context.merchants ?? [],
        tags: context.tags ?? [],
      });
      const result = createDataImportExecutionService(
        dependencies,
      ).executeBatch({
        ledgerId: "ledger-1",
        units: unitsOf([
          incomeTable(
            rows.map((row, index) =>
              incomeRow({
                日期: `2026-09-17 1${index}:00:00`,
                ...row,
              }),
            ),
          ),
        ]),
        timeZoneOffsetMinutes: 0,
        userId: "user-1",
      });
      return { dependencies, result };
    }

    function createNormalInputs(
      dependencies: ReturnType<typeof createDependencies>,
    ) {
      return vi
        .mocked(dependencies.transactionImportService.createNormal)
        .mock.calls.map(([input]) => input);
    }

    const foodRoot: CategoryImportEntry = {
      id: "food-root",
      name: "Food",
      parentId: null,
      type: "expense",
    };

    it("一级、二级分类名称只差大小写时复用已有分类，不新建分类", async () => {
      const { dependencies, result } = executeRows(
        [{ 一级分类: "food", 二级分类: "grocery" }],
        {
          categories: [
            foodRoot,
            {
              id: "grocery-child",
              name: "Grocery",
              parentId: "food-root",
              type: "expense",
            },
          ],
        },
      );

      expect((await result).successCount).toBe(1);
      expect(
        dependencies.categoryImportService.createCategory,
      ).not.toHaveBeenCalled();
      expect(createNormalInputs(dependencies)[0]).toMatchObject({
        items: [expect.objectContaining({ categoryId: "grocery-child" })],
      });
    });

    describe("以小分类为主", () => {
      const housingRoot: CategoryImportEntry = {
        id: "housing-root",
        name: "住房",
        parentId: null,
        type: "expense",
      };
      const utilities: CategoryImportEntry = {
        id: "utilities-child",
        name: "水电",
        parentId: "housing-root",
        type: "expense",
      };

      it("大分类名不同、小分类只对上一个时直接用那个小分类，不新建", async () => {
        const { dependencies, result } = executeRows(
          [{ 一级分类: "房屋租赁", 二级分类: "水电" }],
          { categories: [housingRoot, utilities] },
        );

        expect((await result).successCount).toBe(1);
        expect(
          dependencies.categoryImportService.createCategory,
        ).not.toHaveBeenCalled();
        expect(createNormalInputs(dependencies)[0]).toMatchObject({
          items: [expect.objectContaining({ categoryId: "utilities-child" })],
        });
      });

      it("同名小分类在多个大分类下时不猜，新建大分类和小分类", async () => {
        const { dependencies, result } = executeRows(
          [{ 一级分类: "房屋租赁", 二级分类: "水电" }],
          {
            categories: [
              housingRoot,
              utilities,
              foodRoot,
              { ...utilities, id: "food-utilities", parentId: "food-root" },
            ],
          },
        );

        expect((await result).successCount).toBe(1);
        expect(
          dependencies.categoryImportService.createCategory,
        ).toHaveBeenCalledTimes(2);
      });

      it("大分类已存在时在它下面新建小分类，不用别的大分类下的同名小分类", async () => {
        const { dependencies, result } = executeRows(
          [{ 一级分类: "food", 二级分类: "水电" }],
          { categories: [housingRoot, utilities, foodRoot] },
        );

        expect((await result).successCount).toBe(1);
        const createCategory = vi.mocked(
          dependencies.categoryImportService.createCategory,
        );
        expect(createCategory).toHaveBeenCalledOnce();
        expect(createCategory).toHaveBeenCalledWith(
          expect.objectContaining({ name: "水电", parentId: "food-root" }),
        );
      });

      it("系统分类与这次导入新建的小分类不参与只按小分类的匹配", async () => {
        const { dependencies, result } = executeRows(
          [
            { 一级分类: "交通", 二级分类: "其他" },
            { 一级分类: "娱乐", 二级分类: "其他" },
            { 一级分类: "银行", 二级分类: "手续费" },
          ],
          {
            categories: [
              {
                id: "fee-root",
                name: "手续费",
                parentId: null,
                systemKey: "transfer_fee",
                type: "expense",
              },
              {
                id: "fee-child",
                name: "手续费",
                parentId: "fee-root",
                type: "expense",
              },
            ],
          },
        );

        expect((await result).successCount).toBe(3);
        const created = vi
          .mocked(dependencies.categoryImportService.createCategory)
          .mock.calls.map(([input]) => `${input.parentId ?? ""}/${input.name}`);
        expect(created).toEqual([
          "/交通",
          "root-交通/其他",
          "/娱乐",
          "root-娱乐/其他",
          "/银行",
          "root-银行/手续费",
        ]);
      });
    });

    it("同一批次内只差大小写的新分类只创建一次，并使用首次出现的写法", async () => {
      const { dependencies, result } = executeRows([
        { 一级分类: "Travel", 二级分类: "Hotel" },
        { 一级分类: "travel", 二级分类: "hotel" },
      ]);

      expect((await result).successCount).toBe(2);
      const createCategory = vi.mocked(
        dependencies.categoryImportService.createCategory,
      );
      expect(createCategory).toHaveBeenCalledTimes(2);
      expect(createCategory).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Travel", parentId: null }),
      );
      expect(createCategory).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Hotel", parentId: "root-Travel" }),
      );
      for (const input of createNormalInputs(dependencies)) {
        expect(input).toMatchObject({
          items: [expect.objectContaining({ categoryId: "root-Travel-Hotel" })],
        });
      }
    });

    it("商家分类名称只差大小写时复用已有商家分类，不新建", async () => {
      const { dependencies, result } = executeRows([{ 商家分类: "online" }], {
        tags: [{ id: "tag-online", name: "Online" }],
      });

      expect((await result).successCount).toBe(1);
      expect(
        dependencies.merchantImportService.createTag,
      ).not.toHaveBeenCalled();
      expect(
        dependencies.merchantImportService.createMerchant,
      ).toHaveBeenCalledWith(
        expect.objectContaining({ tagIds: ["tag-online"] }),
      );
    });

    it("同一批次内只差大小写的新商家分类只创建一次，并使用首次出现的写法", async () => {
      const { dependencies, result } = executeRows([
        { 商家分类: "Online", 商家: "商家A" },
        { 商家分类: "online", 商家: "商家B" },
      ]);

      expect((await result).successCount).toBe(2);
      const createTag = vi.mocked(dependencies.merchantImportService.createTag);
      expect(createTag).toHaveBeenCalledOnce();
      expect(createTag).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Online" }),
      );
      expect(
        dependencies.merchantImportService.createMerchant,
      ).toHaveBeenCalledWith(
        expect.objectContaining({ name: "商家B", tagIds: ["tag-Online"] }),
      );
    });

    it.each([
      ["名称", ["Amazon"]],
      ["别名", ["亚马逊", "AMZN"]],
    ])(
      "商家%s只差大小写时复用已有商家，不新建商家",
      async (_label, matchNames: string[]) => {
        const input = matchNames[matchNames.length - 1].toLowerCase();
        const { dependencies, result } = executeRows([{ 商家: input }], {
          merchants: [{ id: "merchant-amazon", matchNames, tagIds: [] }],
        });

        expect((await result).successCount).toBe(1);
        expect(
          dependencies.merchantImportService.createMerchant,
        ).not.toHaveBeenCalled();
        expect(createNormalInputs(dependencies)[0]).toMatchObject({
          merchantId: "merchant-amazon",
        });
      },
    );

    it("同一批次内只差大小写的新商家只创建一次，并使用首次出现的写法", async () => {
      const { dependencies, result } = executeRows([
        { 商家: "Costco" },
        { 商家: "costco" },
      ]);

      expect((await result).successCount).toBe(2);
      const createMerchant = vi.mocked(
        dependencies.merchantImportService.createMerchant,
      );
      expect(createMerchant).toHaveBeenCalledOnce();
      expect(createMerchant).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Costco" }),
      );
      for (const input of createNormalInputs(dependencies)) {
        expect(input).toMatchObject({ merchantId: "merchant-Costco" });
      }
    });

    it("账本里没有、但对上预设商家时按预设添加，预设的其他写法也归到这家", async () => {
      const { dependencies, result } = executeRows(
        [{ 商家: "セブン" }, { 商家: "7-Eleven" }],
        {
          preset: {
            merchant: {
              id: "merchant-seven",
              matchNames: ["セブン-イレブン", "セブン", "7-Eleven"],
              tagIds: ["tag-convenience"],
            },
            tags: [{ id: "tag-convenience", name: "便利店" }],
          },
        },
      );

      expect((await result).successCount).toBe(2);
      const { addPresetMerchant, createMerchant } =
        dependencies.merchantImportService;
      expect(addPresetMerchant).toHaveBeenCalledOnce();
      expect(addPresetMerchant).toHaveBeenCalledWith({
        ledgerId: "ledger-1",
        name: "セブン",
      });
      expect(createMerchant).not.toHaveBeenCalled();
      for (const input of createNormalInputs(dependencies)) {
        expect(input).toMatchObject({ merchantId: "merchant-seven" });
      }
    });

    it("商家留空时导入为无商家记录，不创建商家和商家分类", async () => {
      const { dependencies, result } = executeRows([
        { 商家: "", 商家分类: "超市" },
      ]);

      expect((await result).successCount).toBe(1);
      expect(
        dependencies.merchantImportService.createMerchant,
      ).not.toHaveBeenCalled();
      expect(
        dependencies.merchantImportService.createTag,
      ).not.toHaveBeenCalled();
      expect(createNormalInputs(dependencies)[0]).toMatchObject({
        merchantId: null,
      });
    });

    describe("不同商家之间存在只差大小写的名称或别名", () => {
      const merchants: MerchantImportEntry[] = [
        { id: "merchant-a", matchNames: ["商家A", "abc"], tagIds: [] },
        { id: "merchant-b", matchNames: ["ABC"], tagIds: [] },
      ];

      it("存在原文完全一致的匹配时优先使用，不报歧义", async () => {
        const { dependencies, result } = executeRows([{ 商家: "ABC" }], {
          merchants,
        });

        expect((await result).successCount).toBe(1);
        expect(createNormalInputs(dependencies)[0]).toMatchObject({
          merchantId: "merchant-b",
        });
      });

      it("没有原文匹配且不区分大小写匹配到多个商家时报商家歧义", async () => {
        const { dependencies, result } = executeRows([{ 商家: "Abc" }], {
          merchants,
        });

        const awaited = await result;
        expect(awaited.failureCount).toBe(1);
        expect(awaited.details[0]).toMatchObject({
          reason: dataImportExecutionErrorMessages.merchantAmbiguous("Abc"),
          status: "failed",
        });
        expect(
          dependencies.merchantImportService.createMerchant,
        ).not.toHaveBeenCalled();
      });
    });
  });

  it("缺失的分类、商家标签、商家和账户会自动创建后写入交易", async () => {
    const units = unitsOf([incomeTable([incomeRow()])]);
    const dependencies = createDependencies();
    const service = createDataImportExecutionService(dependencies);

    const result = await service.executeBatch({
      ledgerId: "ledger-1",
      units,
      timeZoneOffsetMinutes: 0,
      userId: "user-1",
    });

    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledWith({
      currency: "JPY",
      holder: { kind: "member", userId: "user-1" },
      ledgerId: "ledger-1",
      name: "钱包",
      type: "cash",
      userId: "user-1",
    });
    expect(
      dependencies.categoryImportService.createCategory,
    ).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        name: "餐饮",
        parentId: null,
        type: "expense",
      }),
    );
    expect(
      dependencies.categoryImportService.createCategory,
    ).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ name: "食材", type: "expense" }),
    );
    expect(dependencies.merchantImportService.createTag).toHaveBeenCalledWith({
      ledgerId: "ledger-1",
      name: "超市",
    });
    expect(
      dependencies.merchantImportService.createMerchant,
    ).toHaveBeenCalledWith({
      ledgerId: "ledger-1",
      name: "业务超市",
      tagIds: ["tag-超市"],
    });
    expect(
      dependencies.transactionImportService.createNormal,
    ).toHaveBeenCalledOnce();
    expect(result).toMatchObject({
      failureCount: 0,
      successCount: 1,
    });
  });

  it("内容相同的两笔记录均正常导入", async () => {
    const units = unitsOf([incomeTable([incomeRow(), incomeRow()])]);
    const dependencies = createDependencies();
    const result = await executeUnits(dependencies, units);
    expect(
      dependencies.transactionImportService.createNormal,
    ).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({
      successCount: 2,
      failureCount: 0,
      details: [],
    });
  });

  it("账户持有人匹配不到账本成员时按无持有人继续导入并计入警告", async () => {
    const units = unitsOf([incomeTable([incomeRow({ 账户持有人: "小明" })])]);
    const dependencies = createDependencies();
    const service = createDataImportExecutionService(dependencies);

    const result = await service.executeBatch({
      ledgerId: "ledger-1",
      units,
      timeZoneOffsetMinutes: 0,
      userId: "user-1",
    });

    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledWith(expect.objectContaining({ holder: null }));
    expect(
      dependencies.transactionImportService.createNormal,
    ).toHaveBeenCalledOnce();
    expect(result.successCount).toBe(1);
    expect(result.failureCount).toBe(0);
    expect(result.holderMissingCount).toBe(1);
    expect(result.details).toEqual([
      expect.objectContaining({
        status: "holderMissing",
        reason: expect.stringContaining("小明"),
      }),
    ]);
  });

  it("转账两侧持有人都匹配不到账本成员时合并展示提示且仍继续导入", async () => {
    const units = unitsOf([
      transferTable([
        {
          交易类型: "转账",
          日期: "2026-09-17 12:00:00",
          转出账户: "钱包",
          转出账户币种: "JPY",
          转出账户持有人: "小明",
          转入账户: "银行卡",
          转入账户币种: "JPY",
          转入账户持有人: "小红",
          金额: "5000",
        },
      ]),
    ]);
    const dependencies = createDependencies();
    const service = createDataImportExecutionService(dependencies);

    const result = await service.executeBatch({
      ledgerId: "ledger-1",
      units,
      timeZoneOffsetMinutes: 0,
      userId: "user-1",
    });

    expect(
      dependencies.transactionImportService.createTransfer,
    ).toHaveBeenCalledOnce();
    expect(result.successCount).toBe(1);
    expect(result.holderMissingCount).toBe(1);
    expect(result.details[0]?.reason).toContain("小明");
    expect(result.details[0]?.reason).toContain("小红");
  });

  it("转账两侧持有人是同一个未匹配姓名时提示只展示一次", async () => {
    const units = unitsOf([
      transferTable([
        {
          交易类型: "转账",
          日期: "2026-09-17 12:00:00",
          转出账户: "钱包",
          转出账户币种: "JPY",
          转出账户持有人: "小明",
          转入账户: "银行卡",
          转入账户币种: "JPY",
          转入账户持有人: "小明",
          金额: "5000",
        },
      ]),
    ]);
    const dependencies = createDependencies();
    const service = createDataImportExecutionService(dependencies);

    const result = await service.executeBatch({
      ledgerId: "ledger-1",
      units,
      timeZoneOffsetMinutes: 0,
      userId: "user-1",
    });

    expect(result.holderMissingCount).toBe(1);
    const occurrences = result.details[0]?.reason.split("小明").length ?? 0;
    expect(occurrences - 1).toBe(1);
  });

  it("账本内存在多个同显示名成员时该行判定为失败", async () => {
    const units = unitsOf([incomeTable([incomeRow()])]);
    const dependencies = createDependencies();
    vi.mocked(dependencies.accountImportService.loadContext).mockResolvedValue({
      accounts: [],
      holders: [
        { displayName: "淞文", userId: "user-1" },
        { displayName: "淞文", userId: "user-2" },
      ],
    });
    const service = createDataImportExecutionService(dependencies);

    const result = await service.executeBatch({
      ledgerId: "ledger-1",
      units,
      timeZoneOffsetMinutes: 0,
      userId: "user-1",
    });

    expect(
      dependencies.accountImportService.createAccount,
    ).not.toHaveBeenCalled();
    expect(result.successCount).toBe(0);
    expect(result.failureCount).toBe(1);
    expect(result.details[0]).toMatchObject({ status: "failed" });
  });

  it("缺失二级分类时该行失败，且不会残留新建的一级分类", async () => {
    const units = unitsOf([incomeTable([incomeRow({ 二级分类: "" })])]);
    const dependencies = createDependencies();
    const service = createDataImportExecutionService(dependencies);

    const result = await service.executeBatch({
      ledgerId: "ledger-1",
      units,
      timeZoneOffsetMinutes: 0,
      userId: "user-1",
    });

    expect(
      dependencies.categoryImportService.createCategory,
    ).not.toHaveBeenCalled();
    expect(result.failureCount).toBe(1);
    expect(result.successCount).toBe(0);
    expect(result.details[0]).toMatchObject({ status: "failed" });
  });

  it("商家名称歧义时该行失败，且不会残留新建的商家标签", async () => {
    const units = unitsOf([incomeTable([incomeRow()])]);
    const dependencies = createDependencies();
    vi.mocked(dependencies.merchantImportService.loadContext).mockResolvedValue(
      {
        merchants: [
          { id: "merchant-1", matchNames: ["业务超市"], tagIds: [] },
          { id: "merchant-2", matchNames: ["业务超市"], tagIds: [] },
        ],
        tags: [],
      },
    );
    const service = createDataImportExecutionService(dependencies);

    const result = await service.executeBatch({
      ledgerId: "ledger-1",
      units,
      timeZoneOffsetMinutes: 0,
      userId: "user-1",
    });

    expect(dependencies.merchantImportService.createTag).not.toHaveBeenCalled();
    expect(result.failureCount).toBe(1);
    expect(result.successCount).toBe(0);
    expect(result.details[0]).toMatchObject({ status: "failed" });
  });

  it("单笔数据库失败不会阻断同批次后续记录", async () => {
    const units = unitsOf([
      incomeTable([
        incomeRow({ 商家: "商家A" }),
        incomeRow({ 商家: "商家B", 日期: "2026-09-17 11:00:00" }),
      ]),
    ]);
    const dependencies = createDependencies();
    vi.mocked(dependencies.transactionImportService.createNormal)
      .mockRejectedValueOnce(
        new RepositoryError("transaction_create_failed", "交易写入失败。"),
      )
      .mockResolvedValueOnce({ recordId: "record-2" });
    const service = createDataImportExecutionService(dependencies);

    const result = await service.executeBatch({
      ledgerId: "ledger-1",
      units,
      timeZoneOffsetMinutes: 0,
      userId: "user-1",
    });

    expect(
      dependencies.transactionImportService.createNormal,
    ).toHaveBeenCalledTimes(2);
    expect(result.failureCount).toBe(1);
    expect(result.successCount).toBe(1);
    expect(result.details[0]).toMatchObject({
      reason: "交易写入失败。",
      rowNumbers: [2],
      status: "failed",
    });
    // 后台导入（#1242）按单元记下结果与记录 ID，顺序与传入的单元一致。
    expect(result.unitResults).toEqual([
      { reason: "交易写入失败。", retryable: true, status: "failed" },
      { recordId: "record-2", status: "succeeded", warning: null },
    ]);
  });

  it("只执行传入的这一批单元并返回本批统计", async () => {
    const rows = Array.from({ length: 3 }, (_, index) =>
      incomeRow({ 商家: `商家${index + 1}` }),
    );
    const units = unitsOf([incomeTable(rows)]);
    const dependencies = createDependencies();
    const service = createDataImportExecutionService(dependencies);

    const result = await service.executeBatch({
      ledgerId: "ledger-1",
      timeZoneOffsetMinutes: 0,
      units,
      userId: "user-1",
    });

    expect(result).toMatchObject({ successCount: 3 });
    expect(
      dependencies.transactionImportService.createNormal,
    ).toHaveBeenCalledTimes(3);
  });

  it("转账按两侧账户创建并调用转账写入接口", async () => {
    const units = unitsOf([
      transferTable([
        {
          交易类型: "转账",
          日期: "2026-09-17 12:00:00",
          转出账户: "钱包",
          转出账户币种: "JPY",
          转出账户持有人: "淞文",
          转入账户: "银行卡",
          转入账户币种: "JPY",
          转入账户持有人: "淞文",
          金额: "5000",
        },
      ]),
    ]);
    const dependencies = createDependencies();
    const service = createDataImportExecutionService(dependencies);

    const result = await service.executeBatch({
      ledgerId: "ledger-1",
      units,
      timeZoneOffsetMinutes: 0,
      userId: "user-1",
    });

    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledTimes(2);
    expect(
      dependencies.transactionImportService.createTransfer,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "account-钱包",
        transferAmount: 5000,
        transferTargetAccountId: "account-银行卡",
      }),
    );
    expect(result.successCount).toBe(1);
  });
});

describe("余额变更导入", () => {
  it("正负差值使用独立写入，失败不阻断后续行并正确汇总结果", async () => {
    const d = createDependencies();
    vi.mocked(
      d.transactionImportService.createBalanceAdjustment,
    ).mockRejectedValueOnce(
      new RepositoryError(
        "create_failed",
        dataImportExecutionErrorMessages.rowFailed,
      ),
    );
    const units = unitsOf([
      makeBalanceAdjustmentTable([
        { 金额: "100" },
        { 金额: "-20" },
        { 金额: "30" },
      ]),
    ]);
    const result = await createDataImportExecutionService(d).executeBatch({
      ledgerId: "ledger-1",
      userId: "user-1",
      timeZoneOffsetMinutes: -540,
      units,
    });
    expect(result).toMatchObject({
      successCount: 2,
      failureCount: 1,
    });
    expect(result.details).toMatchObject([
      { sheet: "balanceAdjustment", status: "failed", rowNumbers: [2] },
    ]);
    expect(
      d.transactionImportService.createBalanceAdjustment,
    ).toHaveBeenCalledTimes(3);
    expect(
      d.transactionImportService.createBalanceAdjustment,
    ).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        signedDelta: -20,
        accountId: "account-现金",
        timeZoneOffsetMinutes: -540,
      }),
    );
    expect(d.accountImportService.createAccount).toHaveBeenCalledTimes(1);
    expect(d.accountImportService.createAccount).toHaveBeenCalledWith({
      ledgerId: "ledger-1",
      userId: "user-1",
      currency: "JPY",
      name: "现金",
      holder: null,
      type: "cash",
    });
  });
  it.each([false, true])(
    "归档账户不会误建同名账户；有效账户存在时优先使用：%s",
    async (active) => {
      const d = createDependencies();
      const archived = {
        id: "archived",
        isArchived: true,
        currency: "JPY",
        name: "现金",
        holder: null,
        type: "cash" as const,
      };
      vi.mocked(d.accountImportService.loadContext).mockResolvedValue({
        accounts: [
          archived,
          ...(active ? [{ ...archived, id: "active", isArchived: false }] : []),
        ],
        holders: [],
      });
      const result = await createDataImportExecutionService(d).executeBatch({
        ledgerId: "ledger-1",
        userId: "user-1",
        timeZoneOffsetMinutes: 0,
        units: unitsOf([makeBalanceAdjustmentTable()]),
      });
      expect(result.successCount).toBe(active ? 1 : 0);
      expect(d.accountImportService.createAccount).not.toHaveBeenCalled();
      if (active)
        expect(
          d.transactionImportService.createBalanceAdjustment,
        ).toHaveBeenCalledWith(
          expect.objectContaining({ accountId: "active" }),
        );
      else {
        expect(
          d.transactionImportService.createBalanceAdjustment,
        ).not.toHaveBeenCalled();
        expect(result.details[0].reason).toBe(
          "该账户已删除，无法导入余额变更。",
        );
      }
    },
  );
  it("未知持有人按无持有人创建并显示警告", async () => {
    const d = createDependencies();
    const result = await createDataImportExecutionService(d).executeBatch({
      ledgerId: "ledger-1",
      userId: "user-1",
      timeZoneOffsetMinutes: 0,
      units: unitsOf([
        makeBalanceAdjustmentTable([{ 账户持有人: "陌生成员" }]),
      ]),
    });
    expect(result).toMatchObject({
      successCount: 1,
      failureCount: 0,
      holderMissingCount: 1,
    });
    expect(d.accountImportService.createAccount).toHaveBeenCalledWith(
      expect.objectContaining({ holder: null }),
    );
  });
});

describe("持有人映射", () => {
  function executeWithMapping(
    dependencies: ReturnType<typeof createDependencies>,
    units: ReturnType<typeof unitsOf>,
    holderMapping: ImportHolderMapping,
  ) {
    return createDataImportExecutionService(dependencies).executeBatch({
      holderMapping,
      ledgerId: "ledger-1",
      timeZoneOffsetMinutes: 0,
      units,
      userId: "user-1",
    });
  }

  it("未匹配姓名映射到账本成员后按该成员创建账户且不再警告", async () => {
    const dependencies = createDependencies();

    const result = await executeWithMapping(
      dependencies,
      unitsOf([incomeTable([incomeRow({ 账户持有人: "小明" })])]),
      { 小明: member("user-1") },
    );

    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        holder: { kind: "member", userId: "user-1" },
      }),
    );
    expect(result).toMatchObject({
      failureCount: 0,
      holderMissingCount: 0,
      successCount: 1,
    });
    expect(result.details).toEqual([]);
  });

  it("明确映射为无持有人时按无持有人创建账户且不再警告", async () => {
    const dependencies = createDependencies();

    const result = await executeWithMapping(
      dependencies,
      unitsOf([incomeTable([incomeRow({ 账户持有人: "小明" })])]),
      { 小明: none },
    );

    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledWith(expect.objectContaining({ holder: null }));
    expect(result).toMatchObject({ holderMissingCount: 0, successCount: 1 });
    expect(result.details).toEqual([]);
  });

  it("映射优先于按显示名匹配", async () => {
    const dependencies = createDependencies();
    vi.mocked(dependencies.accountImportService.loadContext).mockResolvedValue({
      accounts: [],
      holders: [
        { displayName: "淞文", userId: "user-1" },
        { displayName: "小红", userId: "user-2" },
      ],
    });

    await executeWithMapping(
      dependencies,
      unitsOf([incomeTable([incomeRow()])]),
      { 淞文: member("user-2") },
    );

    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        holder: { kind: "member", userId: "user-2" },
      }),
    );
  });

  it("同显示名成员的歧义姓名有映射时不再失败", async () => {
    const dependencies = createDependencies();
    vi.mocked(dependencies.accountImportService.loadContext).mockResolvedValue({
      accounts: [],
      holders: [
        { displayName: "淞文", userId: "user-1" },
        { displayName: "淞文", userId: "user-2" },
      ],
    });

    const result = await executeWithMapping(
      dependencies,
      unitsOf([incomeTable([incomeRow()])]),
      { 淞文: member("user-2") },
    );

    expect(result).toMatchObject({ failureCount: 0, successCount: 1 });
    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        holder: { kind: "member", userId: "user-2" },
      }),
    );
  });

  it("映射后命中已有账户时复用而不重复创建", async () => {
    const dependencies = createDependencies();
    vi.mocked(dependencies.accountImportService.loadContext).mockResolvedValue({
      accounts: [
        {
          currency: "JPY",
          holder: { kind: "member", userId: "user-1" },
          id: "account-existing",
          isArchived: false,
          name: "钱包",
          type: "cash",
        },
      ],
      holders: [{ displayName: "淞文", userId: "user-1" }],
    });

    const result = await executeWithMapping(
      dependencies,
      unitsOf([
        incomeTable([
          incomeRow({ 账户持有人: "小明" }),
          incomeRow({ 账户持有人: "小红", 日期: "2026-09-18 10:00:00" }),
        ]),
      ]),
      { 小明: member("user-1"), 小红: member("user-1") },
    );

    expect(
      dependencies.accountImportService.createAccount,
    ).not.toHaveBeenCalled();
    expect(
      dependencies.transactionImportService.createNormal,
    ).toHaveBeenCalledTimes(2);
    expect(
      dependencies.transactionImportService.createNormal,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        payments: [{ accountId: "account-existing", amount: null }],
      }),
    );
    expect(result.successCount).toBe(2);
  });

  it("多个姓名映射到同一成员时共用同一个新建账户", async () => {
    const dependencies = createDependencies();

    await executeWithMapping(
      dependencies,
      unitsOf([
        incomeTable([
          incomeRow({ 账户持有人: "小明" }),
          incomeRow({ 账户持有人: "小红", 日期: "2026-09-18 10:00:00" }),
        ]),
      ]),
      { 小明: member("user-1"), 小红: member("user-1") },
    );

    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledTimes(1);
  });

  it("转账两侧持有人都应用映射", async () => {
    const dependencies = createDependencies();

    const result = await executeWithMapping(
      dependencies,
      unitsOf([
        transferTable([
          {
            交易类型: "转账",
            日期: "2026-09-17 10:00:00",
            转出账户: "钱包",
            转出账户币种: "JPY",
            转出账户持有人: "小明",
            转入账户: "银行卡",
            转入账户币种: "JPY",
            转入账户持有人: "小红",
            金额: "100",
          },
        ]),
      ]),
      { 小明: member("user-1"), 小红: none },
    );

    expect(
      vi
        .mocked(dependencies.accountImportService.createAccount)
        .mock.calls.map(([input]) => [input.name, input.holder]),
    ).toEqual([
      ["钱包", { kind: "member", userId: "user-1" }],
      ["银行卡", null],
    ]);
    expect(result).toMatchObject({ holderMissingCount: 0, successCount: 1 });
  });

  it("映射未覆盖的未匹配姓名仍按无持有人继续并警告", async () => {
    const dependencies = createDependencies();

    const result = await executeWithMapping(
      dependencies,
      unitsOf([incomeTable([incomeRow({ 账户持有人: "小明" })])]),
      { 小红: member("user-1") },
    );

    expect(result.holderMissingCount).toBe(1);
  });

  it("映射包含非账本成员的 userId 时整批拒绝且不写入任何数据", async () => {
    const dependencies = createDependencies();

    await expect(
      executeWithMapping(
        dependencies,
        unitsOf([incomeTable([incomeRow({ 账户持有人: "小明" })])]),
        { 小明: member("user-outsider") },
      ),
    ).rejects.toMatchObject({
      code: "reference_invalid",
      message: dataImportExecutionErrorMessages.holderMappingInvalid,
    });

    expectNoWrites(dependencies);
  });

  it("文件姓名与对象原型属性同名时不会被当作映射命中", async () => {
    const dependencies = createDependencies();

    const result = await executeWithMapping(
      dependencies,
      unitsOf([incomeTable([incomeRow({ 账户持有人: "constructor" })])]),
      {},
    );

    expect(result.holderMissingCount).toBe(1);
  });

  it("loadHolderMappingOptions 返回与校验映射一致的成员与待邀请成员", async () => {
    const dependencies = createDependencies();

    await expect(
      createDataImportExecutionService(dependencies).loadHolderMappingOptions({
        ledgerId: "ledger-1",
        userId: "user-1",
      }),
    ).resolves.toEqual({
      members: [{ displayName: "淞文", userId: "user-1" }],
      placeholders: [{ displayName: "奶奶", id: placeholderId }],
    });
    expect(
      dependencies.ledgerPlaceholderImportService.listUnclaimed,
    ).toHaveBeenCalledWith({ ledgerId: "ledger-1", userId: "user-1" });
  });

  it("loadMerchantNames 返回商家的全部匹配名称并去重", async () => {
    const dependencies = createDependencies();
    vi.mocked(dependencies.merchantImportService.loadContext).mockResolvedValue(
      {
        merchants: [
          { id: "m-1", matchNames: ["永旺", "AEON"], tagIds: [] },
          { id: "m-2", matchNames: ["AEON", "肯德基"], tagIds: [] },
        ],
        tags: [],
      },
    );

    await expect(
      createDataImportExecutionService(dependencies).loadMerchantNames({
        ledgerId: "ledger-1",
      }),
    ).resolves.toEqual(["永旺", "AEON", "肯德基"]);
  });

  it("prepareMerchantMerges 合并后的名称对上预设商家时按预设添加", async () => {
    const dependencies = createDependencies();
    vi.mocked(
      dependencies.merchantImportService.addPresetMerchant,
    ).mockResolvedValue({
      merchant: { id: "m-preset", matchNames: ["西松屋"], tagIds: [] },
      tags: [],
    });

    await createDataImportExecutionService(dependencies).prepareMerchantMerges({
      ledgerId: "ledger-1",
      merges: [{ aliases: ["西松屋1"], name: "西松屋" }],
    });

    const { addAliases, createMerchant } = dependencies.merchantImportService;
    expect(createMerchant).not.toHaveBeenCalled();
    expect(addAliases).toHaveBeenCalledWith({
      aliases: ["西松屋1"],
      ledgerId: "ledger-1",
      merchantId: "m-preset",
    });
  });

  it("prepareMerchantMerges 找到或新建合并后的商家，别名跳过属于别的商家的写法", async () => {
    const dependencies = createDependencies();
    vi.mocked(dependencies.merchantImportService.loadContext).mockResolvedValue(
      {
        merchants: [
          { id: "m-1", matchNames: ["西松屋"], tagIds: [] },
          { id: "m-2", matchNames: ["西松屋2"], tagIds: [] },
        ],
        tags: [],
      },
    );

    await createDataImportExecutionService(dependencies).prepareMerchantMerges({
      ledgerId: "ledger-1",
      merges: [
        { aliases: ["西松屋1", "西松屋2"], name: "西松屋" },
        { aliases: ["鹤桥商店街"], name: "鹤桥商业街" },
      ],
    });

    const { addAliases, createMerchant } = dependencies.merchantImportService;
    expect(createMerchant).toHaveBeenCalledTimes(1);
    expect(createMerchant).toHaveBeenCalledWith({
      ledgerId: "ledger-1",
      name: "鹤桥商业街",
      tagIds: [],
    });
    expect(addAliases).toHaveBeenNthCalledWith(1, {
      aliases: ["西松屋1"],
      ledgerId: "ledger-1",
      merchantId: "m-1",
    });
    expect(addAliases).toHaveBeenNthCalledWith(2, {
      aliases: ["鹤桥商店街"],
      ledgerId: "ledger-1",
      merchantId: "merchant-鹤桥商业街",
    });
  });
});

describe("待邀请成员映射", () => {
  const transferRow = {
    交易类型: "转账",
    日期: "2026-09-17 10:00:00",
    转出账户: "钱包",
    转出账户币种: "JPY",
    转出账户持有人: "外婆",
    转入账户: "银行卡",
    转入账户币种: "JPY",
    转入账户持有人: "奶奶",
    金额: "100",
  };

  function newPlaceholder(displayName: string) {
    return { displayName, kind: "newPlaceholder" } as const;
  }

  function placeholder(id: string) {
    return { kind: "placeholder", placeholderId: id } as const;
  }

  function execute(
    dependencies: ReturnType<typeof createDependencies>,
    units: ReturnType<typeof unitsOf>,
    holderMapping: ImportHolderMapping,
  ) {
    return createDataImportExecutionService(dependencies).executeBatch({
      holderMapping,
      ledgerId: "ledger-1",
      timeZoneOffsetMinutes: 0,
      units,
      userId: "user-1",
    });
  }

  it("本批的新建意图去重后只调用一次批量确保，并返回已解析的映射", async () => {
    const dependencies = createDependencies();

    const result = await execute(
      dependencies,
      unitsOf([
        incomeTable([
          incomeRow({ 账户持有人: "外婆" }),
          incomeRow({ 账户持有人: "外公", 日期: "2026-09-18 10:00:00" }),
          incomeRow({ 账户持有人: "外婆", 日期: "2026-09-19 10:00:00" }),
        ]),
      ]),
      {
        外公: newPlaceholder("外公"),
        外婆: newPlaceholder("外婆"),
        小明: member("user-1"),
        小红: none,
      },
    );

    expect(
      dependencies.ledgerPlaceholderImportService.ensureForImport,
    ).toHaveBeenCalledTimes(1);
    expect(
      dependencies.ledgerPlaceholderImportService.ensureForImport,
    ).toHaveBeenCalledWith({
      displayNames: ["外公", "外婆"],
      ledgerId: "ledger-1",
      userId: "user-1",
    });
    expect(result.resolvedHolderMapping).toEqual({
      外公: placeholder("new-外公"),
      外婆: placeholder("new-外婆"),
      小明: member("user-1"),
      小红: none,
    });
    expect(result).toMatchObject({
      createdPlaceholderCount: 2,
      holderMissingCount: 0,
      successCount: 3,
    });
    expect(
      vi
        .mocked(dependencies.accountImportService.createAccount)
        .mock.calls.map(([input]) => input.holder),
    ).toEqual([placeholder("new-外婆"), placeholder("new-外公")]);
  });

  it("批量确保复用了现有同名待邀请成员时不计入新建数", async () => {
    const dependencies = createDependencies();
    vi.mocked(
      dependencies.ledgerPlaceholderImportService.ensureForImport,
    ).mockResolvedValue(new Map([["奶奶", placeholderId.toUpperCase()]]));

    const result = await execute(
      dependencies,
      unitsOf([incomeTable([incomeRow({ 账户持有人: "奶奶" })])]),
      { 奶奶: newPlaceholder("奶奶") },
    );

    expect(result.createdPlaceholderCount).toBe(0);
    expect(result.resolvedHolderMapping).toEqual({
      奶奶: placeholder(placeholderId.toUpperCase()),
    });
  });

  it("后续批次提交已解析的映射时不再调用批量确保，只校验待邀请成员仍可用", async () => {
    const dependencies = createDependencies();

    const result = await execute(
      dependencies,
      unitsOf([incomeTable([incomeRow({ 账户持有人: "奶奶" })])]),
      { 奶奶: placeholder(placeholderId) },
    );

    expect(
      dependencies.ledgerPlaceholderImportService.ensureForImport,
    ).not.toHaveBeenCalled();
    expect(
      dependencies.ledgerPlaceholderImportService.listUnclaimed,
    ).toHaveBeenCalledWith({ ledgerId: "ledger-1", userId: "user-1" });
    expect(result).toMatchObject({
      createdPlaceholderCount: 0,
      holderMissingCount: 0,
      resolvedHolderMapping: { 奶奶: placeholder(placeholderId) },
      successCount: 1,
    });
    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ holder: placeholder(placeholderId) }),
    );
  });

  it("映射里没有待邀请成员时不读取待邀请成员，也不调用批量确保", async () => {
    const dependencies = createDependencies();

    await execute(dependencies, unitsOf([incomeTable([incomeRow()])]), {
      小明: none,
    });

    expect(
      dependencies.ledgerPlaceholderImportService.listUnclaimed,
    ).not.toHaveBeenCalled();
    expect(
      dependencies.ledgerPlaceholderImportService.ensureForImport,
    ).not.toHaveBeenCalled();
  });

  it.each([
    [
      "不属于当前账本或已认领的待邀请成员",
      { 奶奶: placeholder("placeholder-x") },
    ],
    [
      "非账本成员（同批还有新建意图）",
      { 奶奶: newPlaceholder("奶奶"), 小明: member("user-outsider") },
    ],
    [
      "已失效的待邀请成员（同批还有新建意图）",
      { 奶奶: placeholder("placeholder-x"), 外婆: newPlaceholder("外婆") },
    ],
  ] as const)("映射包含%s时整批拒绝且不写入", async (_name, holderMapping) => {
    const dependencies = createDependencies();

    await expect(
      execute(
        dependencies,
        unitsOf([incomeTable([incomeRow({ 账户持有人: "奶奶" })])]),
        holderMapping,
      ),
    ).rejects.toMatchObject({
      code: "reference_invalid",
      message: dataImportExecutionErrorMessages.holderMappingInvalid,
    });
    expectNoWrites(dependencies);
  });

  it("非管理员提交新建意图时整批拒绝，不执行本批", async () => {
    const dependencies = createDependencies();
    const denied = new AuthorizationError(
      "permission_denied",
      ledgerPlaceholderMemberErrorMessages.permission_denied,
    );
    vi.mocked(
      dependencies.ledgerPlaceholderImportService.ensureForImport,
    ).mockRejectedValue(denied);

    await expect(
      execute(
        dependencies,
        unitsOf([incomeTable([incomeRow({ 账户持有人: "奶奶" })])]),
        { 奶奶: newPlaceholder("奶奶") },
      ),
    ).rejects.toBe(denied);
    expect(
      dependencies.accountImportService.createAccount,
    ).not.toHaveBeenCalled();
    expect(
      dependencies.transactionImportService.createNormal,
    ).not.toHaveBeenCalled();
  });

  it.each([
    [
      "placeholder_name_member_conflict",
      dataImportExecutionErrorMessages.newPlaceholderMemberConflict(["淞文"]),
    ],
    [
      "placeholder_name_conflict",
      dataImportExecutionErrorMessages.newPlaceholderNameConflict,
    ],
  ] as const)(
    "批量确保返回 %s 时转换为导入的安全文案，不执行本批",
    async (code, message) => {
      const dependencies = createDependencies();
      vi.mocked(
        dependencies.ledgerPlaceholderImportService.ensureForImport,
      ).mockRejectedValue(
        new ConflictError(code, ledgerPlaceholderMemberErrorMessages[code]),
      );

      const failure = await execute(
        dependencies,
        unitsOf([
          incomeTable([
            incomeRow({ 账户持有人: "淞文" }),
            incomeRow({ 账户持有人: "外婆", 日期: "2026-09-18 10:00:00" }),
          ]),
        ]),
        { 外婆: newPlaceholder("外婆"), 淞文: newPlaceholder("淞文") },
      ).catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(ConflictError);
      expect(failure).toMatchObject({
        code: "holder_mapping_conflict",
        message,
      });
      expect(
        dependencies.accountImportService.createAccount,
      ).not.toHaveBeenCalled();
      expect(
        dependencies.categoryImportService.createCategory,
      ).not.toHaveBeenCalled();
      expect(
        dependencies.transactionImportService.createNormal,
      ).not.toHaveBeenCalled();
    },
  );

  it("同名同币种的成员、待邀请成员与无持有人账户各自独立复用", async () => {
    const dependencies = createDependencies();
    const account = {
      currency: "JPY",
      isArchived: false,
      name: "钱包",
      type: "cash" as const,
    };
    vi.mocked(dependencies.accountImportService.loadContext).mockResolvedValue({
      accounts: [
        { ...account, holder: null, id: "account-none" },
        { ...account, holder: placeholder(placeholderId), id: "account-p" },
        { ...account, holder: member("user-1"), id: "account-m" },
      ],
      holders: [{ displayName: "淞文", userId: "user-1" }],
    });

    const result = await execute(
      dependencies,
      unitsOf([
        incomeTable([
          incomeRow({ 账户持有人: "奶奶" }),
          incomeRow({ 账户持有人: "淞文", 日期: "2026-09-18 10:00:00" }),
          incomeRow({ 账户持有人: "", 日期: "2026-09-19 10:00:00" }),
          incomeRow({ 账户持有人: "小红", 日期: "2026-09-20 10:00:00" }),
        ]),
      ]),
      { 奶奶: placeholder(placeholderId.toUpperCase()), 小红: none },
    );

    expect(
      dependencies.accountImportService.createAccount,
    ).not.toHaveBeenCalled();
    expect(
      vi
        .mocked(dependencies.transactionImportService.createNormal)
        .mock.calls.map(([input]) => input.payments[0].accountId),
    ).toEqual(["account-p", "account-m", "account-none", "account-none"]);
    expect(result).toMatchObject({ holderMissingCount: 0, successCount: 4 });
  });

  it("待邀请成员账户不会被未映射、按无持有人继续的姓名误复用", async () => {
    const dependencies = createDependencies();
    vi.mocked(dependencies.accountImportService.loadContext).mockResolvedValue({
      accounts: [
        {
          currency: "JPY",
          holder: placeholder(placeholderId),
          id: "account-p",
          isArchived: false,
          name: "钱包",
          type: "cash",
        },
      ],
      holders: [],
    });

    const result = await execute(
      dependencies,
      unitsOf([incomeTable([incomeRow({ 账户持有人: "奶奶" })])]),
      {},
    );

    // 未映射的姓名保持 #780：警告并按无持有人继续，不按名字自动匹配待邀请成员。
    expect(result.holderMissingCount).toBe(1);
    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledWith(expect.objectContaining({ holder: null }));
  });

  it("转账两侧与余额变更都应用待邀请成员映射", async () => {
    const dependencies = createDependencies();

    const result = await execute(
      dependencies,
      unitsOf([
        transferTable([transferRow]),
        makeBalanceAdjustmentTable([{ 账户持有人: "奶奶" }]),
      ]),
      { 外婆: newPlaceholder("外婆"), 奶奶: placeholder(placeholderId) },
    );

    expect(
      vi
        .mocked(dependencies.accountImportService.createAccount)
        .mock.calls.map(([input]) => [input.name, input.holder]),
    ).toEqual([
      ["钱包", placeholder("new-外婆")],
      ["银行卡", placeholder(placeholderId)],
      ["现金", placeholder(placeholderId)],
    ]);
    expect(result).toMatchObject({
      createdPlaceholderCount: 1,
      failureCount: 0,
      holderMissingCount: 0,
      successCount: 2,
    });
    expect(
      dependencies.transactionImportService.createBalanceAdjustment,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: "account-现金" }),
    );
  });
});

describe("账户类型参与账户匹配", () => {
  function accountEntry(
    id: string,
    type: "bank" | "cash" | "other",
    overrides: { isArchived?: boolean } = {},
  ) {
    return {
      currency: "JPY",
      holder: null,
      id,
      isArchived: false,
      name: "账户1",
      type,
      ...overrides,
    };
  }

  function dependenciesWith(accounts: ReturnType<typeof accountEntry>[]) {
    const dependencies = createDependencies();
    vi.mocked(dependencies.accountImportService.loadContext).mockResolvedValue({
      accounts,
      holders: [],
    });
    vi.mocked(
      dependencies.accountImportService.createAccount,
    ).mockImplementation(async ({ name, type }) => ({
      accountId: `account-${name}-${type}`,
    }));
    return dependencies;
  }

  function execute(
    dependencies: ReturnType<typeof createDependencies>,
    tables: ParsedTable[],
  ) {
    return createDataImportExecutionService(dependencies).executeBatch({
      ledgerId: "ledger-1",
      timeZoneOffsetMinutes: 0,
      units: unitsOf(tables),
      userId: "user-1",
    });
  }

  function accountRow(accountType: string, 日期 = "2026-09-17 10:00:00") {
    return incomeRow({
      日期,
      账户: "账户1",
      账户持有人: "",
      账户类型: accountType,
    });
  }

  function normalAccountIds(
    dependencies: ReturnType<typeof createDependencies>,
  ) {
    return vi
      .mocked(dependencies.transactionImportService.createNormal)
      .mock.calls.map(([input]) => input.payments[0].accountId);
  }

  it("名称、持有人、币种、类型都相同时复用已有账户，类型不同时按行里的类型新建", async () => {
    const dependencies = dependenciesWith([
      accountEntry("existing-cash", "cash"),
    ]);

    const result = await execute(dependencies, [
      incomeTable([
        accountRow("现金"),
        accountRow("银行卡", "2026-09-18 10:00:00"),
      ]),
    ]);

    expect(result).toMatchObject({ failureCount: 0, successCount: 2 });
    expect(normalAccountIds(dependencies)).toEqual([
      "existing-cash",
      "account-账户1-bank",
    ]);
    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ name: "账户1", type: "bank" }),
    );
  });

  it("已有「其他」类型的账户可以用「其他」匹配到", async () => {
    const dependencies = dependenciesWith([
      accountEntry("existing-other", "other"),
    ]);

    await execute(dependencies, [incomeTable([accountRow("其他")])]);

    expect(normalAccountIds(dependencies)).toEqual(["existing-other"]);
    expect(
      dependencies.accountImportService.createAccount,
    ).not.toHaveBeenCalled();
  });

  it("同一批次中同名、同持有人、同币种、同类型的新账户只创建一次，类型不同则分别创建", async () => {
    const dependencies = dependenciesWith([]);

    const result = await execute(dependencies, [
      incomeTable([
        accountRow("现金"),
        accountRow("现金", "2026-09-18 10:00:00"),
        accountRow("银行卡", "2026-09-19 10:00:00"),
      ]),
      transferTable([
        {
          交易类型: "转账",
          日期: "2026-09-20 10:00:00",
          转出账户: "账户1",
          转出账户币种: "JPY",
          转出账户类型: "银行卡",
          转入账户: "账户1",
          转入账户币种: "JPY",
          转入账户类型: "现金",
          金额: "100",
        },
      ]),
    ]);

    expect(result).toMatchObject({ failureCount: 0, successCount: 4 });
    expect(
      vi
        .mocked(dependencies.accountImportService.createAccount)
        .mock.calls.map(([input]) => input.type),
    ).toEqual(["cash", "bank"]);
    expect(normalAccountIds(dependencies)).toEqual([
      "account-账户1-cash",
      "account-账户1-cash",
      "account-账户1-bank",
    ]);
    expect(
      dependencies.transactionImportService.createTransfer,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: "account-账户1-bank",
        transferTargetAccountId: "account-账户1-cash",
      }),
    );
  });

  it("只有其他类型的同名账户已归档时，余额变更按行里的类型新建账户而不是拒绝", async () => {
    const dependencies = dependenciesWith([
      accountEntry("archived-cash", "cash", { isArchived: true }),
    ]);

    const result = await execute(dependencies, [
      makeBalanceAdjustmentTable([{ 账户: "账户1", 账户类型: "银行卡" }]),
    ]);

    expect(result).toMatchObject({ failureCount: 0, successCount: 1 });
    expect(
      dependencies.accountImportService.createAccount,
    ).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ name: "账户1", type: "bank" }),
    );
  });

  it.each(["2000；1500", "0；3500"])(
    "多账户导入在 Service 层保留顺序及金额 %s，分别匹配持有人",
    async (amounts) => {
      const dependencies = createDependencies();
      const units = unitsOf([
        incomeTable([
          incomeRow({
            账户: "礼品卡；信用卡",
            账户持有人: "；淞文",
            账户类型: "其他；信用卡",
            付款金额: amounts,
            金额: "3500",
          }),
        ]),
      ]);
      expect(units).toHaveLength(1);
      const result = await executeUnits(dependencies, units);
      expect(result).toMatchObject({ successCount: 1, failureCount: 0 });
      expect(
        dependencies.accountImportService.createAccount,
      ).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          name: "礼品卡",
          holder: null,
          type: "other",
        }),
      );
      expect(
        dependencies.accountImportService.createAccount,
      ).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          name: "信用卡",
          holder: { kind: "member", userId: "user-1" },
          type: "credit_card",
        }),
      );
      expect(
        dependencies.transactionImportService.createNormal,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          payments: [
            { accountId: "account-礼品卡", amount: amounts.split("；")[0] },
            { accountId: "account-信用卡", amount: amounts.split("；")[1] },
          ],
        }),
      );
    },
  );

  it.each([
    ["100", "30", "expense"],
    ["30", "100", "income"],
    ["30", "30", "expense"],
  ] as const)(
    "收支混合合并一笔并按净额确定类型：支出 %s 收入 %s",
    async (expense, income, type) => {
      const dependencies = createDependencies();
      const units = unitsOf([
        incomeTable([
          incomeRow({ 账单关联: "B1", 交易类型: "收入", 金额: income }),
          incomeRow({ 账单关联: "B1", 交易类型: "支出", 金额: expense }),
        ]),
      ]);
      expect(units).toHaveLength(1);
      const result = await executeUnits(dependencies, units);
      expect(result.successCount).toBe(1);
      expect(
        dependencies.transactionImportService.createNormal,
      ).toHaveBeenCalledOnce();
      expect(
        dependencies.transactionImportService.createNormal,
      ).toHaveBeenCalledWith(expect.objectContaining({ type }));
    },
  );

  it.each([false, true])(
    "单/多账户导出文件原样导入时按名称、持有人、币种、类型匹配原账户（多账户=%s）",
    async (multi) => {
      const data = createDataExportFixture();
      // 导入要求必须有二级分类，只保留有二级分类的明细，让每条记录都能成功导入。
      data.records[0].items = data.records[0].items.filter(
        (item) => item.categoryId === "lunch",
      );
      const normal = data.records[0];
      if (normal.type !== "normal") throw new Error("测试数据不正确");
      if (multi)
        normal.payments = [
          { accountId: "cash", amount: "100" },
          { accountId: "bank", amount: "23.45" },
        ];
      const file = new File(
        [await buildDataExportWorkbook(data)],
        "export.xlsx",
      );
      const { result: validation, units } = await analyzeImportFile(file);
      expect(validation.ok).toBe(true);

      const dependencies = createDependencies();
      const userIdByName: Record<string, string> = {
        小明: "user-ming",
        小红: "user-hong",
      };
      vi.mocked(
        dependencies.accountImportService.loadContext,
      ).mockResolvedValue({
        accounts: data.accounts.map((account) => ({
          currency: account.currency,
          holder: account.holder
            ? { kind: "member", userId: userIdByName[account.holder.name] }
            : null,
          id: account.id,
          isArchived: false,
          name: account.name,
          type: account.type,
        })),
        holders: Object.entries(userIdByName).map(([displayName, userId]) => ({
          displayName,
          userId,
        })),
      });

      const result = await createDataImportExecutionService(
        dependencies,
      ).executeBatch({
        ledgerId: "ledger-1",
        timeZoneOffsetMinutes: 0,
        units,
        userId: "user-1",
      });

      expect(result).toMatchObject({ failureCount: 0, successCount: 3 });
      expect(
        dependencies.accountImportService.createAccount,
      ).not.toHaveBeenCalled();
      const { createBalanceAdjustment, createNormal, createTransfer } =
        vi.mocked(dependencies.transactionImportService);
      expect(
        [
          ...createNormal.mock.calls.flatMap(([input]) =>
            input.payments.map((payment) => payment.accountId),
          ),
          ...createTransfer.mock.calls.flatMap(([input]) => [
            input.accountId,
            input.transferTargetAccountId,
          ]),
          ...createBalanceAdjustment.mock.calls.map(
            ([input]) => input.accountId,
          ),
        ].sort(),
      ).toEqual(
        multi
          ? ["bank", "bank", "cash", "cash", "none"]
          : ["bank", "cash", "cash", "none"],
      );
      expect(createNormal.mock.calls[0][0].payments).toEqual(
        multi
          ? [
              { accountId: "cash", amount: "100" },
              { accountId: "bank", amount: "23.45" },
            ]
          : [{ accountId: "cash", amount: null }],
      );
    },
  );
});

/**
 * 交易侧使用真实的导入 Service → 交易 Service → Supabase 仓储，只替换 Supabase 客户端，
 * 用于确认多账户导入最终提交给 create_transaction 的入参。
 */
function createDependenciesWithTransactionWrites(
  multiAccountPaymentEnabled = true,
) {
  const dependencies = createDependencies();
  const supabase = createSupabaseMock();
  // 交易 Service 写入多账户前读取账本的多账户付款开关（#931）；其他查询（重复检测等）
  // 仍返回空结果。
  const ledgerSettings = createSupabaseMock({
    queryResponses: [
      { data: { multi_account_payment_enabled: multiAccountPaymentEnabled } },
    ],
  });
  const client = {
    ...supabase.client,
    from: (table: string) =>
      table === "ledger"
        ? ledgerSettings.client.from(table)
        : supabase.client.from(table),
  };
  const transactionRepository = createSupabaseTransactionRepository(
    client as never,
    dependencies.logger,
  );
  const service = createTransactionService({
    accountQueryService: {
      getTransactionContext: vi.fn(),
      listTransactionOptions: vi.fn(async () =>
        ["礼品卡", "信用卡"].map((name) => ({
          currency: "JPY",
          id: `account-${name}`,
          name,
        })),
      ),
    } as never,
    categoryQueryService: {
      findSummariesByIds: vi.fn(async ({ categoryIds }) =>
        categoryIds.map((id: string) => ({
          id,
          name: id,
          parent_id: null,
          type: "expense" as const,
        })),
      ),
      listActiveSummaries: vi.fn(),
    },
    currentUserId: "user-1",
    ledgerAccessService: {
      getActiveMemberRole: vi.fn(async () => "owner" as const),
    },
    merchantQueryService: {
      findSummariesByIds: vi.fn(async () => []),
      listActiveOptions: vi.fn(),
      listActiveOptionsWithTags: vi.fn(),
    },
    transactionRepository,
  });
  return {
    dependencies: {
      ...dependencies,
      transactionImportService: createTransactionImportService({
        service,
        transactionRepository,
      }),
    },
    rpc: supabase.rpc,
  };
}

describe("多账户导入端到端（#921）", () => {
  it.each([
    ["2000；1500", "2000", "1500"],
    ["0；3500", "0", "3500"],
  ])(
    "付款金额 %s 按顺序写入 create_transaction 的付款明细",
    async (amounts, giftCardAmount, creditCardAmount) => {
      const { dependencies, rpc } = createDependenciesWithTransactionWrites();
      const result = await executeUnits(
        dependencies,
        unitsOf([
          incomeTable([
            incomeRow({
              账户: "礼品卡；信用卡",
              账户持有人: "；淞文",
              账户类型: "其他；信用卡",
              付款金额: amounts,
              金额: "3500",
            }),
          ]),
        ]),
      );

      expect(result).toMatchObject({ failureCount: 0, successCount: 1 });
      expect(rpc).toHaveBeenCalledExactlyOnceWith(
        "create_transaction",
        expect.objectContaining({
          p_ledger_id: "ledger-1",
          p_payments: [
            { accountId: "account-礼品卡", amount: giftCardAmount },
            { accountId: "account-信用卡", amount: creditCardAmount },
          ],
          p_type: "expense",
        }),
      );
    },
  );

  it("账本未开启多账户付款时该行失败并提示先开启，不写入数据库", async () => {
    const { dependencies, rpc } =
      createDependenciesWithTransactionWrites(false);
    const result = await executeUnits(
      dependencies,
      unitsOf([
        incomeTable([
          incomeRow({
            账户: "礼品卡；信用卡",
            账户持有人: "；淞文",
            账户类型: "其他；信用卡",
            付款金额: "2000；1500",
            金额: "3500",
          }),
        ]),
      ]),
    );

    expect(result).toMatchObject({ failureCount: 1, successCount: 0 });
    expect(JSON.stringify(result)).toContain(
      transactionPaymentMessages[
        transactionErrorCodes.paymentMultiAccountDisabled
      ],
    );
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("退款报销分批导入", () => {
  it.each([false, true])(
    "按明细行匹配系统分类和原支出 ID（跨批次：%s）",
    async (split) => {
      const deps = createDependencies();
      vi.mocked(deps.categoryImportService.listCategories).mockResolvedValue([
        {
          id: "refund",
          name: "系统退款",
          parentId: "special",
          type: "income",
          systemKey: "refund",
        },
        {
          id: "reimbursement",
          name: "系统报销",
          parentId: "special",
          type: "income",
          systemKey: "reimbursement",
        },
      ]);
      const ids = [
        "00000000-0000-4000-8000-000000000101",
        "00000000-0000-4000-8000-000000000102",
      ];
      const create = vi.mocked(deps.transactionImportService.createNormal);
      create.mockResolvedValueOnce({ itemIds: ids, recordId: "record-1" });
      const units = unitsOf([
        incomeTable([
          incomeRow({
            交易类型: "收入",
            一级分类: "特殊收入",
            二级分类: "退款",
            原支出行: "5",
            金额: "100",
          }),
          incomeRow({
            交易类型: "收入",
            一级分类: "特殊收入",
            二级分类: "报销",
            原支出行: "5",
            金额: "2000",
            账户币种: "CNY",
          }),
          incomeRow({ 账单关联: "BILL" }),
          incomeRow({ 账单关联: "BILL", 待报销: "是" }),
        ]),
      ]);
      const service = createDataImportExecutionService(deps);
      const input = {
        ledgerId: "ledger-1",
        userId: "user-1",
        timeZoneOffsetMinutes: 0,
      };
      if (split) {
        const first = await service.executeBatch({
          ...input,
          units: units.slice(0, 1),
        });
        expect(first.successCount).toBe(1);
        expect(first.createdExpenseItemIds).toEqual({ "5": ids[1] });
        const second = await service.executeBatch({
          ...input,
          units: units.slice(1),
          previousExpenseItemIds: first.createdExpenseItemIds,
        });
        expect(second.successCount).toBe(2);
      } else {
        const result = await service.executeBatch({
          ...input,
          units: [...units.slice(1), units[0]],
        });
        expect(result.successCount).toBe(3);
        // 先执行原支出，结果仍写回原支出在传入单元里的位置。
        expect(result.unitResults[2]).toMatchObject({
          recordId: "record-1",
          status: "succeeded",
        });
      }
      expect(create).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          items: [
            expect.objectContaining({ amount: 1200 }),
            expect.objectContaining({
              amount: 1200,
              specialStatus: "pendingReimbursement",
            }),
          ],
        }),
        true,
      );
      expect(create).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          items: [
            expect.objectContaining({
              amount: 100,
              categoryId: "refund",
              refundedItemId: ids[1],
            }),
          ],
        }),
      );
      expect(create).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          items: [
            expect.objectContaining({
              amount: 2000,
              categoryId: "reimbursement",
              reimbursementItemId: ids[1],
            }),
          ],
        }),
      );
    },
  );

  it("原支出已写入但读取明细失败时，仅将依赖行报告为失败", async () => {
    const deps = createDependencies();
    vi.mocked(deps.categoryImportService.listCategories).mockResolvedValue([
      {
        id: "refund",
        name: "退款",
        parentId: "special",
        type: "income",
        systemKey: "refund",
      },
    ]);
    const units = unitsOf([
      incomeTable([
        incomeRow(),
        incomeRow({
          交易类型: "收入",
          一级分类: "特殊收入",
          二级分类: "退款",
          原支出行: "2",
          金额: "100",
        }),
      ]),
    ]);
    const result = await executeUnits(deps, units);
    expect(result).toMatchObject({
      successCount: 1,
      failureCount: 1,
      details: [{ rowNumbers: [3], status: "failed" }],
    });
    const create = deps.transactionImportService.createNormal;
    expect(create).toHaveBeenCalledTimes(1);
  });
});
