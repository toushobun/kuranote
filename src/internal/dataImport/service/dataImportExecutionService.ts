import type {
  AccountImportHolder,
  AccountImportHolderRef,
  AccountImportService,
  AccountType,
} from "internal/account";
import type {
  CategoryImportEntry,
  CategoryImportService,
  CategoryType,
} from "internal/category";
import type {
  ImportBatchResult,
  ImportExecutionDetail,
  ImportUnitResult,
} from "internal/dataImport/entity/importExecution";
import type {
  ImportExecutionUnit,
  ImportTransactionGroup,
  IncomeExpenseImportRow,
  TransferImportRow,
} from "internal/dataImport/entity/importRow";
import {
  dataImportErrorCodes,
  dataImportExecutionErrorMessages,
  importIncomeLinkErrorMessages,
} from "internal/dataImport/errors";
import type {
  ImportHolderMapping,
  ResolvedImportHolderMappingValue,
} from "internal/dataImport/schema";
import {
  ledgerPlaceholderMemberErrorCodes,
  type LedgerPlaceholderImportService,
  type LedgerPlaceholderMemberSummary,
} from "internal/ledger";
import type { MerchantImportService } from "internal/merchant";
import {
  AppError,
  ConflictError,
  ValidationError,
} from "internal/shared/errors/appError";
import { isRetryableImportError } from "internal/dataImport/util/importRetry";
import type { Logger } from "internal/shared/logging/logger";
import {
  balanceAdjustmentErrorMessages,
  transactionErrorCodes,
} from "internal/transaction";
import type { BalanceAdjustmentImportRow } from "internal/dataImport/entity/importRow";
import { summarizeIncomeExpenseImport } from "internal/dataImport/util/summarizeIncomeExpenseImport";
import {
  getImportIncomeLinkFieldIssue,
  getImportIncomeLinkRole,
  orderImportIncomeExpenseGroups,
} from "internal/dataImport/util/importIncomeLinks";
import type {
  ImportTransactionItemInput,
  TransactionImportService,
} from "internal/transaction";

type DataImportExecutionDependencies = {
  accountImportService: AccountImportService;
  categoryImportService: CategoryImportService;
  ledgerPlaceholderImportService: LedgerPlaceholderImportService;
  logger: Logger;
  merchantImportService: MerchantImportService;
  transactionImportService: TransactionImportService;
};

export type ExecuteImportBatchInput = {
  /** 用户在持有人映射步骤里选择的「姓名 → 持有人」；优先于按显示名匹配。 */
  holderMapping?: ImportHolderMapping;
  previousExpenseItemIds?: Record<string, string>;
  ledgerId: string;
  timeZoneOffsetMinutes: number;
  /** 浏览器端已解析好的这一批执行单元，数量不得超过 `importBatchSize`。 */
  units: ImportExecutionUnit[];
  userId: string;
};

/** 新建意图都已换成待邀请成员 ID 的映射，后续批次只提交这一份。 */
export type ResolvedImportHolderMapping = Record<
  string,
  ResolvedImportHolderMappingValue
>;

export type ExecuteImportBatchOutput = ImportBatchResult & {
  resolvedHolderMapping: ResolvedImportHolderMapping;
  /** 与 `units` 下标一一对应的结果。 */
  unitResults: ImportUnitResult[];
};

export type ImportHolderMappingOptions = {
  members: AccountImportHolder[];
  /** 未认领的待邀请成员，名字为实时读取的当前名字。 */
  placeholders: LedgerPlaceholderMemberSummary[];
};

export interface DataImportExecutionService {
  executeBatch(
    input: ExecuteImportBatchInput,
  ): Promise<ExecuteImportBatchOutput>;
  /** 持有人映射步骤的下拉候选；与 `executeBatch` 校验映射用的是同一份数据来源。 */
  loadHolderMappingOptions(input: {
    ledgerId: string;
    userId: string;
  }): Promise<ImportHolderMappingOptions>;
  /** 账本商家的名称、显示名与别名；随手记导入识别备注里的商家用（#876）。 */
  loadMerchantNames(input: { ledgerId: string }): Promise<string[]>;
  /**
   * 随手记导入前准备合并的商家（#1238）：按合并后的名称找到或新建商家，
   * 其他写法加为别名；已属于别的商家的写法跳过，避免导入时同名歧义。
   */
  prepareMerchantMerges(input: {
    ledgerId: string;
    merges: ImportMerchantMerge[];
  }): Promise<void>;
}

export type ImportMerchantMerge = { aliases: string[]; name: string };

/**
 * 名称匹配与数据库 `lower(name)` 唯一约束对齐，不区分大小写。
 * 不同对象之间可能存在只差大小写的名称（如商家 A 的别名与商家 B 的名称），
 * 因此原文完全一致的匹配优先；没有原文匹配时才退回不区分大小写的匹配。
 */
function resolveUniqueByName<T>(
  values: T[],
  getNames: (value: T) => string[],
  name: string,
): T[] {
  const exactMatches = values.filter((value) => getNames(value).includes(name));
  if (exactMatches.length > 0) return exactMatches;
  const lowerName = name.toLowerCase();
  return values.filter((value) =>
    getNames(value).some((candidate) => candidate.toLowerCase() === lowerName),
  );
}

function unitRowNumbers(unit: ImportExecutionUnit): number[] {
  return unit.kind === "incomeExpense"
    ? unit.group.rowNumbers
    : [unit.row.rowNumber];
}

function detailForUnit(
  unit: ImportExecutionUnit,
  status: ImportExecutionDetail["status"],
  reason: string,
): ImportExecutionDetail {
  return {
    reason,
    rowNumbers: unitRowNumbers(unit),
    sheet: unit.kind,
    status,
  };
}

/** 约束按 `lower(name)` 判重，名称在匹配键里同样不区分大小写；新建分类仍保存原文。 */
function categoryKey(
  type: CategoryType,
  parentId: string | null,
  name: string,
) {
  return `${type}\u0000${parentId ?? "root"}\u0000${name.toLowerCase()}`;
}

/** 持有人种类与 ID 一起进入复用键，成员、待邀请成员与无持有人的账户互不混用。 */
function holderKey(holder: AccountImportHolderRef | null) {
  if (!holder) return "none";
  return holder.kind === "member"
    ? `member:${holder.userId.toLowerCase()}`
    : `placeholder:${holder.placeholderId.toLowerCase()}`;
}

/**
 * 与账户唯一约束对齐：名称、持有人、币种、账户类型都相同才视为同一个账户。
 * 约束按 `lower(name)` 判重，名称在匹配键里同样不区分大小写；新建账户仍保存原文。
 */
function accountKey(
  name: string,
  holder: AccountImportHolderRef | null,
  currency: string,
  type: AccountType,
) {
  return `${name.toLowerCase()}\u0000${holderKey(holder)}\u0000${currency}\u0000${type}`;
}

function hasPlaceholderReference(mapping: ImportHolderMapping) {
  return Object.values(mapping).some(
    (value) => value.kind === "placeholder" || value.kind === "newPlaceholder",
  );
}

/**
 * 小文件导入的同步批处理编排。文件由浏览器端解析，每次调用只接收并执行这一批
 * 已解析好的执行单元；每个逻辑交易单独捕获执行期错误，因此一条失败不会回滚
 * 已成功的其它交易。真正脱离浏览器的后台任务不属于本 Service 的职责。
 */
export function createDataImportExecutionService({
  accountImportService,
  categoryImportService,
  ledgerPlaceholderImportService,
  logger,
  merchantImportService,
  transactionImportService,
}: DataImportExecutionDependencies): DataImportExecutionService {
  /**
   * 把本批映射里的新建意图换成待邀请成员 ID：名字去重后只调用一次批量确保，
   * 该调用在单一事务内创建或复用，失败时不留下任何待邀请成员。
   */
  async function resolveNewPlaceholders({
    holderMapping,
    holders,
    ledgerId,
    placeholders,
    userId,
  }: {
    holderMapping: ImportHolderMapping;
    holders: AccountImportHolder[];
    ledgerId: string;
    placeholders: LedgerPlaceholderMemberSummary[];
    userId: string;
  }) {
    const displayNames = [
      ...new Set(
        Object.values(holderMapping).flatMap((value) =>
          value.kind === "newPlaceholder" ? [value.displayName.trim()] : [],
        ),
      ),
    ];
    let placeholderIdByName: ReadonlyMap<string, string> = new Map();
    if (displayNames.length > 0) {
      try {
        placeholderIdByName =
          await ledgerPlaceholderImportService.ensureForImport({
            displayNames,
            ledgerId,
            userId,
          });
      } catch (error) {
        if (
          error instanceof AppError &&
          error.code ===
            ledgerPlaceholderMemberErrorCodes.placeholderNameMemberConflict
        ) {
          throw new ConflictError(
            dataImportErrorCodes.holderMappingConflict,
            dataImportExecutionErrorMessages.newPlaceholderMemberConflict(
              displayNames.filter((name) =>
                holders.some((holder) => holder.displayName === name),
              ),
            ),
          );
        }
        if (
          error instanceof AppError &&
          error.code ===
            ledgerPlaceholderMemberErrorCodes.placeholderNameConflict
        ) {
          throw new ConflictError(
            dataImportErrorCodes.holderMappingConflict,
            dataImportExecutionErrorMessages.newPlaceholderNameConflict,
          );
        }
        throw error;
      }
    }

    const existingPlaceholderIds = new Set(
      placeholders.map(({ id }) => id.toLowerCase()),
    );
    const resolvedHolderMapping: ResolvedImportHolderMapping = {};
    for (const [name, value] of Object.entries(holderMapping)) {
      if (value.kind !== "newPlaceholder") {
        resolvedHolderMapping[name] = value;
        continue;
      }
      const placeholderId = placeholderIdByName.get(value.displayName.trim());
      if (!placeholderId) {
        throw new ValidationError(
          dataImportErrorCodes.referenceInvalid,
          dataImportExecutionErrorMessages.holderMappingInvalid,
        );
      }
      resolvedHolderMapping[name] = { kind: "placeholder", placeholderId };
    }
    const createdPlaceholderCount = [...placeholderIdByName.values()].filter(
      (id) => !existingPlaceholderIds.has(id.toLowerCase()),
    ).length;

    return { createdPlaceholderCount, resolvedHolderMapping };
  }

  return {
    async loadHolderMappingOptions({ ledgerId, userId }) {
      const [accountContext, placeholders] = await Promise.all([
        accountImportService.loadContext({ ledgerId, userId }),
        ledgerPlaceholderImportService.listUnclaimed({ ledgerId, userId }),
      ]);
      return { members: accountContext.holders, placeholders };
    },

    async loadMerchantNames({ ledgerId }) {
      const { merchants } = await merchantImportService.loadContext({
        ledgerId,
      });
      return [...new Set(merchants.flatMap((merchant) => merchant.matchNames))];
    },

    async prepareMerchantMerges({ ledgerId, merges }) {
      const { merchants } = await merchantImportService.loadContext({
        ledgerId,
      });
      for (const merge of merges) {
        const matches = resolveUniqueByName(
          merchants,
          (merchant) => merchant.matchNames,
          merge.name,
        );
        if (matches.length > 1) {
          throw new ValidationError(
            dataImportErrorCodes.referenceInvalid,
            dataImportExecutionErrorMessages.merchantAmbiguous(merge.name),
          );
        }
        let merchant = matches[0];
        if (!merchant) {
          // 名称对上预设商家时按预设添加（带图标、别名等），否则新建普通商家。
          const preset = await merchantImportService.addPresetMerchant({
            ledgerId,
            name: merge.name,
          });
          if (preset) {
            merchant = preset.merchant;
          } else {
            const created = await merchantImportService.createMerchant({
              ledgerId,
              name: merge.name,
              tagIds: [],
            });
            merchant = {
              id: created.merchantId,
              matchNames: [merge.name],
              tagIds: [],
            };
          }
          merchants.push(merchant);
        }
        const target = merchant;
        const aliases = merge.aliases.filter((alias) =>
          resolveUniqueByName(
            merchants,
            (candidate) => candidate.matchNames,
            alias,
          ).every((candidate) => candidate.id === target.id),
        );
        if (aliases.length === 0) continue;
        await merchantImportService.addAliases({
          aliases,
          ledgerId,
          merchantId: target.id,
        });
        target.matchNames.push(...aliases);
      }
    },

    async executeBatch({
      holderMapping = {},
      previousExpenseItemIds = {},
      ledgerId,
      timeZoneOffsetMinutes,
      units,
      userId,
    }) {
      const incomeGroups = units.flatMap((unit) =>
        unit.kind === "incomeExpense" ? [unit.group] : [],
      );
      const ordered = orderImportIncomeExpenseGroups(incomeGroups);
      if (ordered.cyclic.length) {
        throw new ValidationError(
          dataImportErrorCodes.referenceInvalid,
          importIncomeLinkErrorMessages.dependencyCycle,
        );
      }
      const batchRows = new Set(
        incomeGroups.flatMap((group) => group.rowNumbers),
      );
      const expenseItemIds = new Map(
        Object.entries(previousExpenseItemIds).filter(
          ([row]) => !batchRows.has(Number(row)),
        ),
      );
      const createdExpenseItemIds: Record<string, string> = {};
      // 收支按退款/报销依赖排序，结果仍按传入下标写回。
      const unitIndexByGroup = new Map<ImportTransactionGroup, number>();
      units.forEach((unit, index) => {
        if (unit.kind === "incomeExpense")
          unitIndexByGroup.set(unit.group, index);
      });
      const orderedUnits: { index: number; unit: ImportExecutionUnit }[] = [
        ...ordered.groups.map((group) => ({
          index: unitIndexByGroup.get(group) ?? -1,
          unit: { group, kind: "incomeExpense" } satisfies ImportExecutionUnit,
        })),
        ...units.flatMap((unit, index) =>
          unit.kind === "incomeExpense" ? [] : [{ index, unit }],
        ),
      ];

      const [categoryEntries, merchantContext, accountContext, placeholders] =
        await Promise.all([
          categoryImportService.listCategories({ ledgerId, userId }),
          merchantImportService.loadContext({ ledgerId }),
          accountImportService.loadContext({ ledgerId, userId }),
          hasPlaceholderReference(holderMapping)
            ? ledgerPlaceholderImportService.listUnclaimed({ ledgerId, userId })
            : Promise.resolve([]),
        ]);

      const categories = [...categoryEntries];
      const merchants = [...merchantContext.merchants];
      const merchantTags = [...merchantContext.tags];
      const accounts = [...accountContext.accounts];
      const holders = [...accountContext.holders];
      // 映射来自客户端，不能信任：写入任何数据之前，成员必须是当前账本的有效成员，
      // 待邀请成员必须属于当前账本且未认领，否则整批拒绝。
      if (
        Object.values(holderMapping).some((value) =>
          value.kind === "member"
            ? !holders.some(
                (holder) =>
                  holder.userId.toLowerCase() === value.userId.toLowerCase(),
              )
            : value.kind === "placeholder"
              ? !placeholders.some(
                  (placeholder) =>
                    placeholder.id.toLowerCase() ===
                    value.placeholderId.toLowerCase(),
                )
              : false,
        )
      ) {
        throw new ValidationError(
          dataImportErrorCodes.referenceInvalid,
          dataImportExecutionErrorMessages.holderMappingInvalid,
        );
      }
      // 新建意图最先写入：批量确保内部独立校验 owner/admin，失败时本批不执行。
      const { createdPlaceholderCount, resolvedHolderMapping } =
        await resolveNewPlaceholders({
          holderMapping,
          holders,
          ledgerId,
          placeholders,
          userId,
        });
      const categoryByKey = new Map(
        categories.map((category) => [
          categoryKey(category.type, category.parentId, category.name),
          category,
        ]),
      );
      const accountByKey = new Map<string, typeof accounts>();
      for (const account of accounts) {
        const key = accountKey(
          account.name,
          account.holder,
          account.currency,
          account.type,
        );
        accountByKey.set(key, [...(accountByKey.get(key) ?? []), account]);
      }

      /**
       * 持有人姓名在账本成员里找不到匹配、也没有在映射里明确选择时不阻断导入：
       * 按「无持有人」继续导入并单独提示，而不是直接判定整条记录失败（Refs #780）。
       */
      function resolveHolder(holderName: string | null): {
        holder: AccountImportHolderRef | null;
        missingName: string | null;
      } {
        if (!holderName) {
          return { holder: null, missingName: null };
        }
        // 用户在映射步骤里明确选择过的姓名（含「无持有人」、待邀请成员）优先，且不再算未匹配。
        if (Object.hasOwn(resolvedHolderMapping, holderName)) {
          const value = resolvedHolderMapping[holderName];
          return {
            holder:
              value.kind === "member"
                ? { kind: "member", userId: value.userId }
                : value.kind === "placeholder"
                  ? { kind: "placeholder", placeholderId: value.placeholderId }
                  : null,
            missingName: null,
          };
        }
        const matches = holders.filter(
          (holder) => holder.displayName === holderName,
        );
        if (matches.length === 0) {
          return { holder: null, missingName: holderName };
        }
        if (matches.length > 1) {
          throw new ValidationError(
            dataImportErrorCodes.referenceInvalid,
            dataImportExecutionErrorMessages.holderAmbiguous(holderName),
          );
        }
        return {
          holder: { kind: "member", userId: matches[0].userId },
          missingName: null,
        };
      }

      async function resolveAccount(input: {
        rejectArchived?: boolean;
        currency: string;
        holderName: string | null;
        name: string;
        type: AccountType;
      }) {
        const { holder, missingName: holderMissingName } = resolveHolder(
          input.holderName,
        );
        const key = accountKey(input.name, holder, input.currency, input.type);
        const candidates = accountByKey.get(key) ?? [];
        const matches = candidates.filter((account) => !account.isArchived);
        if (
          input.rejectArchived &&
          matches.length === 0 &&
          candidates.length > 0
        ) {
          throw new ValidationError(
            transactionErrorCodes.balanceAdjustmentAccountArchived,
            balanceAdjustmentErrorMessages.archivedCreate,
          );
        }
        if (matches.length > 1) {
          throw new ValidationError(
            dataImportErrorCodes.referenceInvalid,
            dataImportExecutionErrorMessages.accountAmbiguous(input.name),
          );
        }
        if (matches.length === 1) {
          return { account: matches[0], holderMissingName };
        }

        const created = await accountImportService.createAccount({
          currency: input.currency,
          holder,
          ledgerId,
          name: input.name,
          type: input.type,
          userId,
        });
        const account = {
          isArchived: false,
          currency: input.currency,
          holder,
          id: created.accountId,
          name: input.name,
          type: input.type,
        };
        accounts.push(account);
        accountByKey.set(key, [account]);
        return { account, holderMissingName };
      }

      /** 这次执行新建的分类不参与只按小分类的匹配，免得导入文件里的同名小分类互相吸走。 */
      const createdCategoryIds = new Set<string>();

      /** 账本里同类型、同名（不区分大小写）且唯一的小分类；系统分类不参与。 */
      function findUniqueChildCategory(type: CategoryType, name: string) {
        const lowerName = name.toLowerCase();
        const systemIds = new Set(
          categories
            .filter((category) => category.systemKey)
            .map((category) => category.id),
        );
        const matches = categories.filter(
          (category) =>
            category.type === type &&
            category.parentId !== null &&
            !category.systemKey &&
            !systemIds.has(category.parentId) &&
            !createdCategoryIds.has(category.id) &&
            category.name.toLowerCase() === lowerName,
        );
        return matches.length === 1 ? matches[0] : null;
      }

      async function resolveCategory(input: {
        childName: string | null;
        parentName: string;
        type: CategoryType;
      }): Promise<CategoryImportEntry> {
        if (!input.childName) {
          throw new ValidationError(
            dataImportErrorCodes.referenceInvalid,
            dataImportExecutionErrorMessages.childCategoryRequired(
              input.parentName,
            ),
          );
        }

        const rootKey = categoryKey(input.type, null, input.parentName);
        let parent = categoryByKey.get(rootKey);
        const sameParent = parent
          ? categoryByKey.get(
              categoryKey(input.type, parent.id, input.childName),
            )
          : undefined;
        if (sameParent) return sameParent;
        // 以小分类为主：账本里没有这个大分类（如「房屋租赁」，账本里叫「住房」），
        // 但小分类名只对上一个已有小分类时，直接用那个小分类。对上多个时不猜。
        // 大分类已存在时仍在它下面新建小分类，避免「餐饮/其他」落到别的大分类下。
        const childMatch = parent
          ? null
          : findUniqueChildCategory(input.type, input.childName);
        if (childMatch) return childMatch;
        if (!parent) {
          const created = await categoryImportService.createCategory({
            ledgerId,
            name: input.parentName,
            parentId: null,
            type: input.type,
            userId,
          });
          createdCategoryIds.add(created.categoryId);
          parent = {
            id: created.categoryId,
            name: input.parentName,
            parentId: null,
            type: input.type,
          };
          categories.push(parent);
          categoryByKey.set(rootKey, parent);
        }

        const childKey = categoryKey(input.type, parent.id, input.childName);
        let child = categoryByKey.get(childKey);
        if (!child) {
          const created = await categoryImportService.createCategory({
            ledgerId,
            name: input.childName,
            parentId: parent.id,
            type: input.type,
            userId,
          });
          createdCategoryIds.add(created.categoryId);
          child = {
            id: created.categoryId,
            name: input.childName,
            parentId: parent.id,
            type: input.type,
          };
          categories.push(child);
          categoryByKey.set(childKey, child);
        }
        return child;
      }

      async function resolveMerchantTag(name: string | null) {
        if (!name) return null;
        // 商家分类约束按 `lower(name)` 判重，匹配同样不区分大小写；新建时保存原文。
        const lowerName = name.toLowerCase();
        let tag = merchantTags.find(
          (candidate) => candidate.name.toLowerCase() === lowerName,
        );
        if (!tag) {
          const created = await merchantImportService.createTag({
            ledgerId,
            name,
          });
          tag = { id: created.tagId, name };
          merchantTags.push(tag);
        }
        return tag;
      }

      async function resolveMerchant(name: string, tagName: string | null) {
        const matches = resolveUniqueByName(
          merchants,
          (merchant) => merchant.matchNames,
          name,
        );
        if (matches.length > 1) {
          throw new ValidationError(
            dataImportErrorCodes.referenceInvalid,
            dataImportExecutionErrorMessages.merchantAmbiguous(name),
          );
        }

        let matched = matches[0];
        if (!matched) {
          // 账本里没有、但名称对上预设商家（正式名或别名）时按预设添加，
          // 之后预设的其他写法也都归到这家商家。
          const preset = await merchantImportService.addPresetMerchant({
            ledgerId,
            name,
          });
          if (preset) {
            matched = preset.merchant;
            merchants.push(matched);
            for (const tag of preset.tags) {
              if (!merchantTags.some((known) => known.id === tag.id))
                merchantTags.push(tag);
            }
          }
        }

        const tag = await resolveMerchantTag(tagName);
        if (matched) {
          const merchant = matched;
          if (tag && !merchant.tagIds.includes(tag.id)) {
            await merchantImportService.addTag({
              ledgerId,
              merchantId: merchant?.id ?? null,
              tagId: tag.id,
            });
            merchant.tagIds.push(tag.id);
          }
          return merchant;
        }

        const created = await merchantImportService.createMerchant({
          ledgerId,
          name,
          tagIds: tag ? [tag.id] : [],
        });
        const merchant = {
          id: created.merchantId,
          matchNames: [name],
          tagIds: tag ? [tag.id] : [],
        };
        merchants.push(merchant);
        return merchant;
      }

      async function executeIncomeExpense(group: ImportTransactionGroup) {
        const first = group.items[0] as IncomeExpenseImportRow;
        const payments = [];
        const holderMissingNames: string[] = [];
        for (const source of first.payments) {
          const { account, holderMissingName } = await resolveAccount({
            currency: source.accountCurrency,
            holderName: source.accountHolder,
            name: source.accountName,
            type: source.accountType,
          });
          payments.push({ accountId: account.id, amount: source.amount });
          if (holderMissingName) holderMissingNames.push(holderMissingName);
        }
        // 商家留空即无商家记录（#1143），此时忽略商家分类。
        const merchant = first.merchantName
          ? await resolveMerchant(first.merchantName, first.merchantTag)
          : null;
        const items: ImportTransactionItemInput[] = [];
        for (const sourceItem of group.items) {
          const fieldIssue = getImportIncomeLinkFieldIssue(sourceItem);
          if (fieldIssue)
            throw new ValidationError(
              dataImportErrorCodes.referenceInvalid,
              fieldIssue.message,
            );
          const role = getImportIncomeLinkRole(sourceItem);
          let category: CategoryImportEntry;
          let targetId: string | undefined;
          if (role) {
            const systemCategory = categories.find(
              (entry) => entry.systemKey === role && entry.type === "income",
            );
            if (!systemCategory)
              throw new ValidationError(
                dataImportErrorCodes.referenceInvalid,
                importIncomeLinkErrorMessages.systemCategoryMissing,
              );
            category = systemCategory;
            targetId = expenseItemIds.get(
              String(sourceItem.originalExpenseRow),
            );
            if (!targetId)
              throw new ValidationError(
                dataImportErrorCodes.referenceInvalid,
                importIncomeLinkErrorMessages.targetNotImported,
              );
          } else {
            category = await resolveCategory({
              childName: sourceItem.childCategoryName,
              parentName: sourceItem.parentCategoryName,
              type: sourceItem.transactionType,
            });
          }
          items.push({
            amount: sourceItem.amount,
            categoryId: category.id,
            ...(sourceItem.pendingReimbursement
              ? { specialStatus: "pendingReimbursement" as const }
              : {}),
            ...(role === "refund" && targetId
              ? { refundedItemId: targetId }
              : {}),
            ...(role === "reimbursement" && targetId
              ? { reimbursementItemId: targetId }
              : {}),
          });
        }
        const { type } = summarizeIncomeExpenseImport(group.items);
        const input = {
          payments,
          items,
          ...(group.attachmentIds
            ? { attachmentIds: group.attachmentIds }
            : {}),
          ledgerId,
          merchantId: merchant?.id ?? null,
          note: first.note,
          timeZoneOffsetMinutes,
          transactionAt: first.transactionAt,
          type,
        } as const;
        const { itemIds: ids, recordId } = group.items.some(
          (item) => item.isLinkTarget,
        )
          ? await transactionImportService.createNormal(input, true)
          : await transactionImportService.createNormal(input);
        // 记录已经提交；若随后读取明细失败，不能把已写入记录报告成失败。
        // 依赖它的收入行会因缺少映射而失败，不会错误关联到其他记录。
        if (ids?.length === group.items.length) {
          group.items.forEach((item, index) => {
            if (!item.isLinkTarget || item.transactionType !== "expense")
              return;
            const row = String(item.rowNumber);
            expenseItemIds.set(row, ids[index]);
            createdExpenseItemIds[row] = ids[index];
          });
        }
        return {
          holderMissingNames,
          recordId,
        };
      }

      async function executeBalanceAdjustment(row: BalanceAdjustmentImportRow) {
        const { account, holderMissingName } = await resolveAccount({
          rejectArchived: true,
          currency: row.accountCurrency,
          holderName: row.accountHolder,
          name: row.accountName,
          type: row.accountType,
        });
        const input = {
          accountId: account.id,
          ledgerId,
          note: row.note,
          timeZoneOffsetMinutes,
          transactionAt: row.transactionAt,
          signedDelta: row.amount,
        };
        const { recordId } =
          await transactionImportService.createBalanceAdjustment(input);
        return {
          holderMissingNames: holderMissingName ? [holderMissingName] : [],
          recordId,
        };
      }

      async function executeTransfer(row: TransferImportRow) {
        const { account: fromAccount, holderMissingName: fromHolderMissing } =
          await resolveAccount({
            currency: row.fromAccountCurrency,
            holderName: row.fromAccountHolder,
            name: row.fromAccountName,
            type: row.fromAccountType,
          });
        const { account: toAccount, holderMissingName: toHolderMissing } =
          await resolveAccount({
            currency: row.toAccountCurrency,
            holderName: row.toAccountHolder,
            name: row.toAccountName,
            type: row.toAccountType,
          });
        const input = {
          accountId: fromAccount.id,
          ledgerId,
          note: row.note,
          timeZoneOffsetMinutes,
          transactionAt: row.transactionAt,
          transferAmount: row.amount,
          transferFeeAmount: row.feeAmount ?? null,
          transferTargetAmount: row.targetAmount ?? row.amount,
          transferTargetAccountId: toAccount.id,
        };
        const { recordId } =
          await transactionImportService.createTransfer(input);
        return {
          holderMissingNames: [fromHolderMissing, toHolderMissing].filter(
            (name): name is string => name !== null,
          ),
          recordId,
        };
      }

      const details: ImportExecutionDetail[] = [];
      let successCount = 0;
      let failureCount = 0;
      let holderMissingCount = 0;

      const unitResults: ImportUnitResult[] = units.map(() => ({
        reason: dataImportExecutionErrorMessages.rowFailed,
        retryable: true,
        status: "failed",
      }));

      for (const { index, unit } of orderedUnits) {
        try {
          const { holderMissingNames, recordId } =
            unit.kind === "incomeExpense"
              ? await executeIncomeExpense(unit.group)
              : unit.kind === "transfer"
                ? await executeTransfer(unit.row)
                : await executeBalanceAdjustment(unit.row);
          successCount += 1;
          let warning: string | null = null;
          if (holderMissingNames.length > 0) {
            holderMissingCount += 1;
            warning = [...new Set(holderMissingNames)]
              .map((name) =>
                dataImportExecutionErrorMessages.holderMissingWarning(name),
              )
              .join("；");
            details.push(detailForUnit(unit, "holderMissing", warning));
          }
          unitResults[index] = { recordId, status: "succeeded", warning };
        } catch (error) {
          failureCount += 1;
          const reason =
            error instanceof AppError
              ? error.message
              : dataImportExecutionErrorMessages.rowFailed;
          if (!(error instanceof AppError)) {
            logger.error("[dataImport] failed to import row unexpectedly", {
              errorName: error instanceof Error ? error.name : "unknown",
              ledgerId,
              rowNumbers: unitRowNumbers(unit),
              sheet: unit.kind,
            });
          }
          details.push(detailForUnit(unit, "failed", reason));
          unitResults[index] = {
            reason,
            retryable: isRetryableImportError(error),
            status: "failed",
          };
        }
      }

      return {
        createdPlaceholderCount,
        ...(Object.keys(createdExpenseItemIds).length
          ? { createdExpenseItemIds }
          : {}),
        details,
        failureCount,
        holderMissingCount,
        resolvedHolderMapping,
        successCount,
        unitResults,
      };
    },
  };
}
