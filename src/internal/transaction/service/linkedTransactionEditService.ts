import type { CurrentLedger } from "internal/ledger";
import { isDiscountSystemKey } from "utils/categorySystemKeys";
import {
  ConflictError,
  ValidationError,
} from "internal/shared/errors/appError";
import {
  transactionErrorCodes,
  transactionLinkedEditErrorMessages,
  transactionPaymentValidationErrorMessages,
  transactionTargetErrorMessages,
  transactionValidationErrorMessages,
} from "internal/transaction/errors";
import type { TransactionPayment } from "internal/transaction/entity/transactionPayment";
import type { UpdateNormalTransactionInput } from "internal/transaction/repository/transactionRepository";
import type { LinkedSiblingItem } from "internal/transaction/repository/linkedTransactionItemRepository";
import type { LinkedTransactionItemService } from "internal/transaction/service/linkedTransactionItemService";
import type { EditTransactionView } from "internal/transaction/service/read/transactionReadModels";
import type { TransactionService } from "internal/transaction/service/transactionService";
import { toRefundMinorUnits } from "internal/transaction/util/refundAllocation";
import {
  validateMultiAccountPaymentSetting,
  validateTransactionPayments,
} from "internal/transaction/util/validateTransactionPayments";

export type LinkedTransactionEditInput = UpdateNormalTransactionInput & {
  expectedRecordUpdatedAt?: string;
  expectedUpdatedAtByItemId: Readonly<Record<string, string>>;
};

export type LinkedTransactionEditServiceDependencies = {
  linkedTransactionItemService: LinkedTransactionItemService;
  transactionService: TransactionService;
};

export interface LinkedTransactionEditService {
  updateNormal(
    currentLedger: CurrentLedger,
    input: LinkedTransactionEditInput,
  ): Promise<void>;
  void(
    currentLedger: CurrentLedger,
    input: { ledgerId: string; transactionRecordId: string },
  ): Promise<void>;
}

type NormalEditInitialValues = Extract<
  EditTransactionView["initialValues"],
  { items: unknown[] }
>;
type ExistingItem = NormalEditInitialValues["items"][number];
type SubmittedItem = UpdateNormalTransactionInput["items"][number];

function sameItemNote(submitted: SubmittedItem, existing: ExistingItem) {
  return (submitted.note ?? null) === (existing.note || null);
}

function hasPositiveAmount(value: string | undefined): boolean {
  const amount = Number(value ?? "0");
  return Number.isFinite(amount) && amount > 0;
}

function isLinkedIncome(item: ExistingItem): boolean {
  return item.businessStatus?.incomeLinkRole != null;
}

function isLinkedTarget(item: ExistingItem): boolean {
  const status = item.businessStatus;
  return Boolean(
    status &&
    status.incomeLinkRole === null &&
    (hasPositiveAmount(status.offsetComposition.refundAmount) ||
      hasPositiveAmount(status.offsetComposition.reimbursementAmount)),
  );
}

function isLinkedItem(item: ExistingItem): boolean {
  return isLinkedIncome(item) || isLinkedTarget(item);
}

function sameAmount(left: string | number, right: string | number): boolean {
  const leftUnits = toRefundMinorUnits(left);
  const rightUnits = toRefundMinorUnits(right);
  return leftUnits !== null && rightUnits !== null && leftUnits === rightUnits;
}

function samePaymentAmount(left: string | null, right: string | null) {
  if (left === null || right === null) return left === right;
  return sameAmount(left, right);
}

/**
 * 付款明细是否发生变化：账户集合、顺序、金额任一不同都算变化（已决事项第
 * 5 条）。单账户（length === 1）时金额由 RPC 推导、不是独立输入，不参与
 * 比较，否则「已持久化金额」与「表单留空（null）」会被误判为变化。
 */
function samePayments(
  existing: readonly TransactionPayment[],
  submitted: readonly TransactionPayment[],
): boolean {
  if (existing.length !== submitted.length) return false;
  return existing.every((payment, index) => {
    const candidate = submitted[index];
    if (!candidate || payment.accountId !== candidate.accountId) {
      return false;
    }
    if (existing.length === 1) return true;
    return samePaymentAmount(payment.amount, candidate.amount);
  });
}

function getNormalInitialValues(
  view: EditTransactionView,
): NormalEditInitialValues {
  if (!("items" in view.initialValues)) {
    throw new ValidationError(
      transactionErrorCodes.updateInvalid,
      transactionTargetErrorMessages.updateInvalid,
    );
  }
  return view.initialValues;
}

function buildSubmittedItemMap(items: SubmittedItem[]) {
  return new Map(
    items.flatMap((item) => (item.id ? [[item.id, item] as const] : [])),
  );
}

function hasDuplicatePersistedItemIds(items: SubmittedItem[]): boolean {
  const itemIds = items.flatMap((item) => (item.id ? [item.id] : []));
  return new Set(itemIds).size !== itemIds.length;
}

function throwUnlinkRequired(): never {
  throw new ValidationError(
    transactionErrorCodes.linkedEditRequiresUnlink,
    transactionLinkedEditErrorMessages.unlinkRequired,
  );
}

function throwSpecialStatusLocked(): never {
  throw new ValidationError(
    transactionErrorCodes.specialStatusInvalid,
    transactionLinkedEditErrorMessages.specialStatusLocked,
  );
}

function throwCategoryInvalid(): never {
  throw new ValidationError(
    transactionErrorCodes.categoryInvalid,
    transactionValidationErrorMessages[transactionErrorCodes.categoryInvalid],
  );
}

function getSubmittedSpecialStatus(
  existing: ExistingItem,
  submitted: SubmittedItem,
) {
  return submitted.specialStatus === undefined
    ? existing.specialStatus
    : submitted.specialStatus;
}

function isDerivedSpecialStatus(
  specialStatus: SubmittedItem["specialStatus"],
): boolean {
  return (
    specialStatus === "reimbursed" || specialStatus === "reimbursementSurplus"
  );
}

function validateProtectedStatuses(
  initial: NormalEditInitialValues,
  input: LinkedTransactionEditInput,
  submittedById: Map<string, SubmittedItem>,
  categoryTypeById: Map<string, "expense" | "income">,
): void {
  const existingById = new Map(
    initial.items.flatMap((item) =>
      item.id ? [[item.id, item] as const] : [],
    ),
  );

  // 结清 / 核销结余是关联计算的派生值，只允许持久化明细把当前值原样回传。
  // 客户端不能借编辑专用解析器把派生状态写入普通明细。
  for (const submitted of input.items) {
    if (!isDerivedSpecialStatus(submitted.specialStatus)) continue;
    const existing = submitted.id ? existingById.get(submitted.id) : undefined;
    if (!existing || submitted.specialStatus !== existing.specialStatus) {
      throwSpecialStatusLocked();
    }
  }

  for (const item of initial.items) {
    if (!item.id || item.specialStatus === null) continue;
    const submitted = submittedById.get(item.id);
    if (!submitted) {
      if (input.type !== initial.type && isLinkedItem(item)) continue;
      throwSpecialStatusLocked();
    }
    // 已有特殊状态必须显式原样回传，不能把字段缺失解释成“保持不变”；
    // 旧普通保存路径会把 undefined 序列化为 null，导致状态被意外清空。
    if (submitted.specialStatus !== item.specialStatus) {
      throwSpecialStatusLocked();
    }
    const categoryChanged = submitted.categoryId !== item.categoryId;
    const categoryType = categoryTypeById.get(submitted.categoryId);
    if (categoryChanged && !categoryType) throwCategoryInvalid();
    if (categoryChanged && categoryType !== "expense") {
      throwSpecialStatusLocked();
    }
  }
}

function validateAssociationUnchanged(
  existing: ExistingItem,
  submitted: SubmittedItem,
): void {
  const role = existing.businessStatus?.incomeLinkRole;
  if (role === "refund") {
    if (
      !submitted.refundedItemId ||
      submitted.reimbursementItemId !== undefined
    ) {
      throwUnlinkRequired();
    }
  }
  if (role === "reimbursement") {
    if (
      !submitted.reimbursementItemId ||
      submitted.refundedItemId !== undefined
    ) {
      throwUnlinkRequired();
    }
  }
}

/**
 * 未关联明细（关联明细以外的明细）有任何新增、删除、修改时，返回整组未关联明细
 * （带在整张小票中的顺序），交给关联编辑 RPC 整组替换；没有变化时返回 null。
 */
function collectSiblingItemsIfChanged(
  initial: NormalEditInitialValues,
  input: LinkedTransactionEditInput,
  linkedItemIds: Set<string>,
  submittedById: Map<string, SubmittedItem>,
): LinkedSiblingItem[] | null {
  const siblingItems = input.items.flatMap((item, sortOrder) =>
    item.id && linkedItemIds.has(item.id) ? [] : [{ ...item, sortOrder }],
  );
  const currentSiblings = initial.items.filter(
    (item) => !item.id || !linkedItemIds.has(item.id),
  );
  const currentIds = new Set(
    initial.items.flatMap((item) => (item.id ? [item.id] : [])),
  );
  const changed =
    siblingItems.length !== currentSiblings.length ||
    siblingItems.some((item) => !item.id || !currentIds.has(item.id)) ||
    currentSiblings.some((current) => {
      const submitted = current.id ? submittedById.get(current.id) : undefined;
      return (
        !submitted ||
        submitted.categoryId !== current.categoryId ||
        !sameAmount(submitted.amount, current.amount) ||
        getSubmittedSpecialStatus(current, submitted) !==
          current.specialStatus ||
        (submitted.refundedItemId ?? null) !==
          (current.refundCandidate?.id ?? null) ||
        (submitted.reimbursementItemId ?? null) !==
          (current.reimbursementCandidate?.id ?? null) ||
        !sameItemNote(submitted, current)
      );
    });
  return changed ? siblingItems : null;
}

export function createLinkedTransactionEditService({
  linkedTransactionItemService,
  transactionService,
}: LinkedTransactionEditServiceDependencies): LinkedTransactionEditService {
  return {
    async updateNormal(currentLedger, input) {
      const canModify = await transactionService.canModify({
        ledgerId: input.ledgerId,
        transactionRecordId: input.transactionRecordId,
      });
      if (!canModify) {
        await transactionService.updateNormal(input);
        return;
      }

      const view = await transactionService.getEditView(
        currentLedger,
        input.transactionRecordId,
      );
      if (!view) {
        await transactionService.updateNormal(input);
        return;
      }
      const initial = getNormalInitialValues(view);
      if (hasDuplicatePersistedItemIds(input.items)) {
        throw new ValidationError(
          transactionErrorCodes.updateInvalid,
          transactionLinkedEditErrorMessages.itemsInvalid,
        );
      }
      const submittedById = buildSubmittedItemMap(input.items);
      const categoryTypeById = new Map(
        view.categoryOptions.map(
          (category) => [category.id, category.type] as const,
        ),
      );
      validateProtectedStatuses(
        initial,
        input,
        submittedById,
        categoryTypeById,
      );

      const linkedItems = initial.items.filter(isLinkedItem);
      if (linkedItems.length === 0) {
        await transactionService.updateNormal(input);
        return;
      }

      // normal 交易的“收入 / 支出”是表单展示语义，不是独立持久化字段。
      // 编辑页跨类型切换会重建空明细面板，无法在保留现有关联的前提下安全同步。
      if (input.type !== initial.type) throwUnlinkRequired();

      const linkedItemIds = new Set(
        linkedItems.flatMap((item) => (item.id ? [item.id] : [])),
      );
      for (const linkedItem of linkedItems) {
        if (!linkedItem.id || !submittedById.has(linkedItem.id)) {
          throw new ValidationError(
            transactionErrorCodes.linkedDeleteForbidden,
            transactionLinkedEditErrorMessages.deleteForbidden,
          );
        }
      }

      const siblingItems = collectSiblingItemsIfChanged(
        initial,
        input,
        linkedItemIds,
        submittedById,
      );

      const paymentsChanged = !samePayments(initial.payments, input.payments);
      const paymentsResult = validateTransactionPayments({
        accountOptions: view.accountOptions,
        items: input.items.map((item) => ({
          amount: item.amount,
          categoryType: categoryTypeById.get(item.categoryId) ?? null,
          isDiscount: isDiscountSystemKey(
            view.categoryOptions.find(
              (category) => category.id === item.categoryId,
            )?.systemKey,
          ),
        })),
        payments: input.payments,
      });
      if (!paymentsResult.ok) {
        throw new ValidationError(
          paymentsResult.error,
          transactionPaymentValidationErrorMessages[paymentsResult.error],
        );
      }
      const paymentSettingResult = validateMultiAccountPaymentSetting({
        multiAccountPaymentEnabled: view.multiAccountPaymentEnabled,
        paymentCount: input.payments.length,
      });
      if (!paymentSettingResult.ok) {
        throw new ValidationError(
          paymentSettingResult.error,
          transactionPaymentValidationErrorMessages[paymentSettingResult.error],
        );
      }
      const changedLinkedItems: Array<{
        existing: ExistingItem;
        submitted: SubmittedItem;
      }> = [];
      for (const existing of linkedItems) {
        if (!existing.id) throwUnlinkRequired();
        const submitted = submittedById.get(existing.id);
        if (!submitted) {
          throw new ValidationError(
            transactionErrorCodes.linkedDeleteForbidden,
            transactionLinkedEditErrorMessages.deleteForbidden,
          );
        }
        if (
          getSubmittedSpecialStatus(existing, submitted) !==
          existing.specialStatus
        ) {
          if (existing.specialStatus !== null) throwSpecialStatusLocked();
          throwUnlinkRequired();
        }
        validateAssociationUnchanged(existing, submitted);
        const categoryChanged = submitted.categoryId !== existing.categoryId;
        const categoryType = categoryTypeById.get(submitted.categoryId);
        if (categoryChanged && !categoryType) throwCategoryInvalid();
        if (
          categoryChanged &&
          ((isLinkedIncome(existing) && categoryType !== "income") ||
            (isLinkedTarget(existing) && categoryType !== "expense"))
        ) {
          throwUnlinkRequired();
        }
        const targetChanged =
          (existing.businessStatus?.incomeLinkRole === "refund" &&
            submitted.refundedItemId !== existing.refundCandidate?.id) ||
          (existing.businessStatus?.incomeLinkRole === "reimbursement" &&
            submitted.reimbursementItemId !==
              existing.reimbursementCandidate?.id);
        if (
          paymentsChanged ||
          categoryChanged ||
          targetChanged ||
          ((isLinkedIncome(existing) || isLinkedTarget(existing)) &&
            submitted.manuallySettled !== undefined) ||
          !sameAmount(submitted.amount, existing.amount) ||
          !sameItemNote(submitted, existing)
        ) {
          changedLinkedItems.push({ existing, submitted });
        }
      }

      const itemUpdates = changedLinkedItems.map(({ existing, submitted }) => {
        if (!existing.id) throwUnlinkRequired();
        const expectedUpdatedAt = input.expectedUpdatedAtByItemId[existing.id];
        if (!expectedUpdatedAt) {
          throw new ConflictError(
            transactionErrorCodes.linkedVersionInvalid,
            transactionLinkedEditErrorMessages.versionInvalid,
          );
        }
        return {
          amount: submitted.amount,
          categoryId: submitted.categoryId,
          expectedUpdatedAt,
          note: submitted.note ?? null,
          transactionItemId: existing.id,
          ...((isLinkedIncome(existing) || isLinkedTarget(existing)) &&
          submitted.manuallySettled !== undefined
            ? { manuallySettled: submitted.manuallySettled }
            : {}),
          ...(existing.businessStatus?.incomeLinkRole === "refund" &&
          submitted.refundedItemId !== existing.refundCandidate?.id
            ? { refundedItemId: submitted.refundedItemId }
            : {}),
          ...(existing.businessStatus?.incomeLinkRole === "reimbursement" &&
          submitted.reimbursementItemId !== existing.reimbursementCandidate?.id
            ? { reimbursementItemId: submitted.reimbursementItemId }
            : {}),
        };
      });

      // 初始值中无商家表示为空字符串（#1143）。
      const merchantChanged = (input.merchantId ?? "") !== initial.merchantId;
      if (
        input.merchantId !== null &&
        merchantChanged &&
        !view.merchantOptions.some(
          (merchant) => merchant.id === input.merchantId,
        )
      ) {
        throw new ValidationError(
          transactionErrorCodes.merchantInvalid,
          transactionValidationErrorMessages[
            transactionErrorCodes.merchantInvalid
          ],
        );
      }

      const metadataChanged =
        merchantChanged ||
        (input.note || null) !== (initial.note || null) ||
        input.transactionAt !== initial.transactionAt;
      if (
        itemUpdates.length === 0 &&
        siblingItems === null &&
        !metadataChanged &&
        input.attachmentIds === undefined
      )
        return;

      await linkedTransactionItemService.updateEdit({
        attachmentIds: input.attachmentIds,
        expectedRecordUpdatedAt: input.expectedRecordUpdatedAt,
        itemUpdates,
        ledgerId: input.ledgerId,
        merchantId: input.merchantId,
        note: input.note,
        payments: input.payments,
        siblingItems,
        transactionAt: input.transactionAt,
        transactionRecordId: input.transactionRecordId,
      });
    },

    async void(currentLedger, input) {
      const canModify = await transactionService.canModify(input);
      if (!canModify) {
        await transactionService.void(input);
        return;
      }
      const view = await transactionService.getEditView(
        currentLedger,
        input.transactionRecordId,
      );
      if (view && "items" in view.initialValues) {
        if (view.initialValues.items.some(isLinkedTarget)) {
          throw new ValidationError(
            transactionErrorCodes.linkedDeleteForbidden,
            transactionLinkedEditErrorMessages.deleteForbidden,
          );
        }
      }
      await transactionService.void(input);
    },
  };
}
