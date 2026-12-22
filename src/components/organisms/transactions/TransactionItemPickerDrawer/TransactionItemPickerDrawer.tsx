import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { useEffect, useMemo, useRef, useState } from "react";

import EditRoundedIcon from "@mui/icons-material/EditRounded";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";
import { routePaths } from "config/paths";
import { EmbeddedPageOverlay } from "molecules/ui/EmbeddedPageOverlay/EmbeddedPageOverlay";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import { TransactionItemAmountDrawer } from "../TransactionItemAmountDrawer/TransactionItemAmountDrawer";
import { formatUnsignedCurrencyAmount } from "utils/transactions";
import { transactionLinkCandidateMessages as m } from "config/transactionStepFlowMessages";
import { BottomSheetDrawer } from "molecules/ui/BottomSheetDrawer/BottomSheetDrawer";
import Stack from "@mui/material/Stack";
import type { Theme } from "@mui/material/styles";
import { categoryCreateMessages } from "config/categoryMessages";
import type { CategoryParentOption } from "types/categories";
import { PickerSearchField } from "molecules/transactions/PickerSearchField/PickerSearchField";
import { SectionGridPicker } from "molecules/transactions/SectionGridPicker/SectionGridPicker";
import { PickerGridCell } from "molecules/transactions/SectionGridPicker/PickerGridCell";
import Typography from "@mui/material/Typography";

import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import { PickerDrawerHeader } from "molecules/transactions/PickerDrawerHeader/PickerDrawerHeader";
import {
  pickerDrawerBodySx,
  pickerDrawerFooterSx,
  pickerDrawerDoneButtonSx,
} from "molecules/transactions/PickerDrawerHeader/pickerDrawerStyles";
import { usePickerColumns } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import {
  pickerDrawerMessages,
  transactionItemPickerMessages,
} from "config/transactionStepFlowMessages";
import {
  isLinkCandidateSettled,
  type TransactionSpecialStatus,
} from "internal/transaction";
import { designTokens } from "theme/theme";
import { transactionPaymentFieldsMessages } from "utils/transactionMessages";
import {
  previewCrossCurrencyLink,
  formatCrossCurrencyRate,
  type LinkExchangeRate,
} from "../TransactionForm/crossCurrencyLinkPreview";
import type {
  TransactionCategoryOption,
  TransactionRefundCandidate,
} from "types/transactions";
import { TransactionPendingReimbursementCheckbox } from "../TransactionPendingReimbursementCheckbox/TransactionPendingReimbursementCheckbox";
import { TransactionLinkCandidatePanel } from "../TransactionLinkCandidatePanel/TransactionLinkCandidatePanel";
import {
  currentTokyoCandidateMonth,
  toTokyoCandidateMonth,
} from "../TransactionLinkCandidatePanel/candidateMonth";
import { useTransactionOffsetEntry } from "../TransactionOffsetEntry/TransactionOffsetEntry";

import type {
  CategoryPickerGroup,
  TransactionItemPickerMode,
  TransactionPickerErrors,
} from "../TransactionForm/TransactionForm.types";
import { matchesCategorySearch } from "./TransactionCategorySearch";

import type { TransactionIncomeLinksContextValue } from "../TransactionForm/TransactionIncomeLinksContext";
import { KuraItemIcon } from "atoms/icons";

type TransactionItemPickerDrawerProps = TransactionIncomeLinksContextValue & {
  categoryGroups: CategoryPickerGroup[];
  categoryParentOptions?: CategoryParentOption[];
  onAddCategory?: (
    parent: CategoryParentOption,
    onCreated: (category: TransactionCategoryOption) => void,
  ) => void;
  editingItemId?: number | null;
  pendingLink?: boolean;
  filteredCategoryOptions: TransactionCategoryOption[];
  onCategoryToggle: (categoryId: string) => void;
  onClose: () => void;
  /** 切换大分类；带 categoryId 时同时选中它，否则选中该组第一个可用小分类。 */
  onGroupSelect: (groupId: string, categoryId?: string) => void;
  onPickerAdd: () => boolean;
  lockedLinkAmounts?: ReadonlyMap<string, string>;
  onPickerModeChange?: (mode: TransactionItemPickerMode) => void;
  onPickerAmountChange?: (amount: string) => void;
  onRemoveItem: (itemId: number) => void;
  onRefundItemChange?: (item: TransactionRefundCandidate | null) => void;
  onReimbursementItemChange?: (item: TransactionRefundCandidate | null) => void;
  onSpecialStatusChange?: (value: TransactionSpecialStatus | null) => void;
  open: boolean;
  pickerAmount: string;
  pickerMode?: TransactionItemPickerMode;
  pickerModeLocked?: boolean;
  /** 每次打开抽屉递增，避免短时间内再次打开时复用上次置顶原支出。 */
  pickerSessionKey?: number;
  pickerCategoryId: string;
  pickerErrors: TransactionPickerErrors;
  pickerRefundCandidate?: TransactionRefundCandidate | null;
  pickerReimbursementCandidate?: TransactionRefundCandidate | null;
  pickerSpecialStatus?: TransactionSpecialStatus | null;
  resolveLinkCandidate?: (
    candidate: TransactionRefundCandidate,
  ) => TransactionRefundCandidate;
  linkAffectedCandidates?: TransactionRefundCandidate[];
  linkAffectedReimbursementCandidates?: TransactionRefundCandidate[];
  selectedAccountCurrency?: string;
  pickerLinkRate?: LinkExchangeRate | null;
  pickerRatePending?: boolean;
  pickerRateMissing?: boolean;
  pickerRateFailed?: boolean;
  pickerRateUnavailable?: boolean;
  onRetryLinkRate?: () => void;
  selectedCategoryGroup?: CategoryPickerGroup;
  specialStatusEnabled?: boolean;
  specialStatusLocked?: boolean;
  /** 多账户时禁用与现有明细相反的一类分类（#1044）。 */
  disabledCategoryType?: "income" | "expense";
  multiAccount?: boolean;
  merchantId?: string;
  merchantName?: string;
};

export function TransactionItemPickerDrawer({
  categoryGroups,
  categoryParentOptions,
  onAddCategory,
  editingItemId = null,
  pendingLink = false,
  filteredCategoryOptions,
  onCategoryToggle,
  onClose,
  onGroupSelect,
  onPickerAdd,
  lockedLinkAmounts,
  onPickerModeChange = () => undefined,
  onPickerAmountChange = () => undefined,
  onRemoveItem,
  onRefundItemChange = () => undefined,
  onReimbursementItemChange = () => undefined,
  onSpecialStatusChange = () => undefined,
  open,
  pickerAmount,
  pickerMode = "expense",
  pickerModeLocked = false,
  pickerSessionKey = 0,
  pickerCategoryId,
  pickerErrors,
  pickerRefundCandidate = null,
  pickerReimbursementCandidate = null,
  pickerSpecialStatus = null,
  resolveLinkCandidate,
  linkAffectedCandidates,
  linkAffectedReimbursementCandidates,
  selectedAccountCurrency,
  pickerLinkRate = null,
  pickerRatePending = false,
  pickerRateMissing = false,
  pickerRateFailed = false,
  pickerRateUnavailable = false,
  onRetryLinkRate,
  selectedCategoryGroup,
  loadRefundPageAction,
  loadReimbursementPageAction,
  specialStatusEnabled = false,
  specialStatusLocked = false,
  disabledCategoryType,
  multiAccount = false,
  merchantId,
  merchantName,
}: TransactionItemPickerDrawerProps) {
  useBackLayer(open, closeDrawer);
  const offsetEntry = useTransactionOffsetEntry();
  const selectedCategoryType = filteredCategoryOptions.find(
    (category) => category.id === pickerCategoryId,
  )?.type;
  const [amountOpen, setAmountOpen] = useState(false);
  const [managing, setManaging] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [activeSectionKey, setActiveSectionKey] = useState<string>();
  const [gridRevision, setGridRevision] = useState(0);
  const { columns, pending, changeColumns } = usePickerColumns("category");
  const isLinkedMode =
    pickerMode === "refund" || pickerMode === "reimbursement";
  const selectedCandidate =
    pickerMode === "refund"
      ? pickerRefundCandidate
      : pickerReimbursementCandidate;
  const initialCandidate =
    selectedCandidate ?? offsetEntry?.candidates[0] ?? null;
  const [candidateMonth, setCandidateMonth] = useState(() =>
    initialCandidate
      ? toTokyoCandidateMonth(initialCandidate.transactionAt)
      : currentTokyoCandidateMonth(),
  );
  const initializedSessionRef = useRef<number | null>(null);
  // 每次重新打开按原支出初始化；切换退款/报销不重置。
  useEffect(() => {
    if (!open) {
      initializedSessionRef.current = null;
      return;
    }
    if (initializedSessionRef.current === pickerSessionKey) return;
    initializedSessionRef.current = pickerSessionKey;
    setCandidateMonth(
      initialCandidate
        ? toTokyoCandidateMonth(initialCandidate.transactionAt)
        : currentTokyoCandidateMonth(),
    );
  }, [open, pickerSessionKey, initialCandidate]);
  const adjustedSelectedCandidate = selectedCandidate
    ? (resolveLinkCandidate?.(selectedCandidate) ?? selectedCandidate)
    : null;
  const selectedIsSettled =
    adjustedSelectedCandidate !== null &&
    isLinkCandidateSettled(adjustedSelectedCandidate);
  const remainingAmount = Number(
    adjustedSelectedCandidate?.remainingRefundableAmount ?? "0",
  );
  const crossCurrency = !!(
    adjustedSelectedCandidate &&
    selectedAccountCurrency &&
    adjustedSelectedCandidate.accountCurrency !== selectedAccountCurrency
  );
  const preview =
    crossCurrency && pickerLinkRate && adjustedSelectedCandidate
      ? previewCrossCurrencyLink({
          amount: pickerAmount.trim() || "0",
          incomeCurrency: selectedAccountCurrency,
          targetCurrency: adjustedSelectedCandidate.accountCurrency,
          remainingAmount: adjustedSelectedCandidate.remainingRefundableAmount,
          rate: pickerLinkRate.rate,
        })
      : null;
  const formattedRate =
    crossCurrency && pickerLinkRate && adjustedSelectedCandidate
      ? formatCrossCurrencyRate(
          pickerLinkRate.rate,
          selectedAccountCurrency,
          adjustedSelectedCandidate.accountCurrency,
          pickerLinkRate.rateDate,
        )
      : null;
  const surplusAmount = preview
    ? Number(preview.businessNetAmount)
    : crossCurrency
      ? 0
      : Math.max(0, Number(pickerAmount || "0") - Math.max(remainingAmount, 0));
  const amountCurrency = adjustedSelectedCandidate?.accountCurrency ?? "";
  const canAddCategory = !!onAddCategory;
  const displayedGroups = useMemo(() => {
    const existingGroups = categoryGroups.filter(
      (group) => group.categories[0]?.type === pickerMode,
    );
    const parents = (categoryParentOptions ?? []).filter(
      (parent) => canAddCategory && parent.type === pickerMode,
    );
    const typeGroups = [
      ...parents.map(
        (parent) =>
          existingGroups.find((group) => group.id === parent.id) ?? {
            iconName: parent.iconName,
            id: parent.id,
            name: parent.name,
            categories: [],
          },
      ),
      ...existingGroups.filter(
        (group) => !parents.some((parent) => parent.id === group.id),
      ),
    ];
    if (!searchText.trim()) return typeGroups;

    return typeGroups
      .map((group) => ({
        ...group,
        categories: group.categories.filter(
          (category) =>
            matchesCategorySearch(group.name, searchText) ||
            matchesCategorySearch(category.name, searchText) ||
            matchesCategorySearch(`${group.name}/${category.name}`, searchText),
        ),
      }))
      .filter((group) => group.categories.length > 0);
  }, [
    categoryGroups,
    categoryParentOptions,
    searchText,
    pickerMode,
    canAddCategory,
  ]);
  const availableParents = (categoryParentOptions ?? []).filter(
    (parent) => parent.type === pickerMode,
  );
  const activeParent =
    availableParents.find(
      (parent) =>
        parent.id === activeSectionKey &&
        displayedGroups.some((group) => group.id === parent.id),
    ) ??
    availableParents.find(
      (parent) => parent.id === selectedCategoryGroup?.id,
    ) ??
    availableParents[0];
  function handleAddCategory() {
    if (!activeParent || pickerMode === disabledCategoryType) return;
    onAddCategory?.(activeParent, (category) => {
      setSearchText("");
      onGroupSelect(category.parentId ?? activeParent.id, category.id);
      setGridRevision((revision) => revision + 1);
    });
  }
  const isCategoryDisabled = (category: TransactionCategoryOption) =>
    category.type === disabledCategoryType;

  function selectCategory(groupId: string, categoryId: string) {
    // 切到别的大分类时直接选中点的小分类；用 toggle 会把自动选中的第一个小分类取消掉。
    if (selectedCategoryGroup?.id !== groupId)
      onGroupSelect(groupId, categoryId);
    else onCategoryToggle(categoryId);
  }

  function handleConfirm() {
    if (onPickerAdd()) closeDrawer();
  }

  function handleDelete() {
    if (editingItemId === null) return;
    onRemoveItem(editingItemId);
    closeDrawer();
  }

  function closeDrawer() {
    setAmountOpen(false);
    setSearchText("");
    onClose();
  }

  return (
    <BottomSheetDrawer
      onClose={closeDrawer}
      open={open}
      sx={itemPickerDrawerSx}
      slotProps={{
        paper: {
          sx: isLinkedMode
            ? itemPickerDrawerPaperSx
            : {
                ...itemPickerDrawerPaperSx,
                height: "88dvh",
                maxHeight: "88dvh",
              },
        },
      }}
    >
      <PickerDrawerHeader
        title={
          editingItemId === null || pendingLink
            ? transactionItemPickerMessages.addTitle
            : transactionItemPickerMessages.editTitle
        }
        closeLabel={transactionItemPickerMessages.close}
        onClose={closeDrawer}
        settings={
          isLinkedMode
            ? undefined
            : {
                columns,
                pending,
                onColumnsChange: changeColumns,
                actions: [
                  ...(onAddCategory
                    ? [
                        {
                          label: categoryCreateMessages.title,
                          icon: <CreateNewFolderOutlinedIcon />,
                          disabled:
                            !activeParent ||
                            pickerMode === disabledCategoryType,
                          onClick: handleAddCategory,
                        },
                      ]
                    : []),
                  {
                    label: pickerDrawerMessages.manageCategories,
                    icon: <ListAltOutlinedIcon />,
                    onClick: () => setManaging(true),
                  },
                ],
              }
        }
      />

      <Box
        sx={
          isLinkedMode
            ? pickerDrawerBodySx
            : {
                ...pickerDrawerBodySx,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }
        }
      >
        <ToggleButtonGroup
          aria-label={transactionItemPickerMessages.typeTitle}
          exclusive
          fullWidth
          onChange={(_, value: TransactionItemPickerMode | null) => {
            if (value) onPickerModeChange(value);
          }}
          size="small"
          sx={typeToggleGroupSx}
          value={pickerMode}
        >
          {transactionItemPickerMessages.typeOptions
            .filter(
              ({ id }) =>
                specialStatusEnabled ||
                (id !== "refund" && id !== "reimbursement"),
            )
            .map(({ id: mode, label }) => (
              <ToggleButton
                aria-label={transactionItemPickerMessages.typeLabel(label)}
                disabled={
                  (pickerModeLocked && mode !== pickerMode) ||
                  (multiAccount && mode !== "expense")
                }
                key={mode}
                value={mode}
              >
                {label}
              </ToggleButton>
            ))}
        </ToggleButtonGroup>
        {isLinkedMode ? (
          <Typography
            color="textSecondary"
            variant="caption"
            sx={{
              display: "block",
              mt: 0.75,
              textAlign: "right",
              color: "text.disabled",
              fontWeight: 400,
            }}
          >
            {transactionItemPickerMessages.linkedHint}
          </Typography>
        ) : null}
        {isLinkedMode ? (
          <TransactionLinkCandidatePanel
            pinInitialSelection={editingItemId !== null}
            key={`${pickerMode}:${pickerSessionKey}`}
            merchantName={merchantName}
            month={candidateMonth}
            onMonthChange={setCandidateMonth}
            kind={pickerMode}
            merchantId={merchantId}
            lockedAmounts={lockedLinkAmounts}
            loadPageAction={
              pickerMode === "refund"
                ? loadRefundPageAction
                : loadReimbursementPageAction
            }
            onChange={
              pickerMode === "refund"
                ? onRefundItemChange
                : onReimbursementItemChange
            }
            value={selectedCandidate}
            resolveLinkCandidate={resolveLinkCandidate}
            linkAffectedCandidates={
              pickerMode === "reimbursement"
                ? linkAffectedReimbursementCandidates
                : linkAffectedCandidates
            }
          />
        ) : (
          <>
            <Box sx={{ flexShrink: 0, mb: 1, mt: 1.5 }}>
              <PickerSearchField
                placeholder={transactionItemPickerMessages.searchCategory}
                value={searchText}
                onChange={setSearchText}
              />
            </Box>

            {displayedGroups.length > 0 ? (
              <SectionGridPicker
                key={`${pickerSessionKey}:${pickerMode}:${searchText}:${gridRevision}`}
                columns={columns}
                onActiveChange={setActiveSectionKey}
                initialSectionKey={selectedCategoryGroup?.id}
                sections={displayedGroups.map((group) => {
                  return {
                    key: group.id,
                    label: group.name,
                    title: (
                      <>
                        <KuraItemIcon name={group.iconName} /> {group.name}
                      </>
                    ),
                    content: (
                      <>
                        {group.categories.map((category) => (
                          <PickerGridCell
                            key={category.id}
                            columns={columns}
                            label={category.name}
                            icon={<KuraItemIcon name={category.iconName} />}
                            selected={pickerCategoryId === category.id}
                            disabled={isCategoryDisabled(category)}
                            onClick={() =>
                              selectCategory(group.id, category.id)
                            }
                          />
                        ))}
                      </>
                    ),
                  };
                })}
              />
            ) : searchText.trim() || filteredCategoryOptions.length > 0 ? (
              <Box sx={emptySearchSx}>
                <Typography color="textSecondary" variant="body2">
                  {transactionItemPickerMessages.noMatchingCategory}
                </Typography>
              </Box>
            ) : (
              <Typography color="textSecondary">
                {transactionItemPickerMessages.missingCategories}
              </Typography>
            )}

            {disabledCategoryType ? (
              <Typography color="textSecondary" variant="caption">
                {transactionPaymentFieldsMessages.categoryTypeRestricted}
              </Typography>
            ) : null}

            {pickerErrors.category ? (
              <Typography color="error" variant="caption">
                {pickerErrors.category}
              </Typography>
            ) : null}

            {specialStatusEnabled &&
            selectedCategoryType === "expense" &&
            (pickerSpecialStatus === null ||
              pickerSpecialStatus === "pendingReimbursement") ? (
              <TransactionPendingReimbursementCheckbox
                checked={
                  specialStatusLocked ||
                  pickerSpecialStatus === "pendingReimbursement"
                }
                disabled={specialStatusLocked}
                onChange={(checked) =>
                  onSpecialStatusChange(checked ? "pendingReimbursement" : null)
                }
              />
            ) : null}
          </>
        )}
        {crossCurrency && pickerRateMissing ? (
          <Alert severity="error" sx={{ mt: 1.5 }}>
            {m.exchangeRateMissing}
          </Alert>
        ) : null}
        {crossCurrency && pickerRateFailed ? (
          <Alert
            severity="warning"
            sx={{ mt: 1.5 }}
            action={
              <Button size="small" onClick={onRetryLinkRate}>
                {m.retryExchangeRate}
              </Button>
            }
          >
            {m.exchangeRateFailed}
          </Alert>
        ) : null}
      </Box>

      <Box sx={pickerDrawerFooterSx}>
        {isLinkedMode ? (
          <ButtonBase
            disabled={!selectedCandidate}
            onClick={() => setAmountOpen(true)}
            sx={{
              width: "100%",
              justifyContent: "space-between",
              textAlign: "left",
              pb: 2,
              gap: 1,
            }}
          >
            <Stack>
              <Typography sx={{ fontWeight: 800 }}>
                {pickerMode === "refund"
                  ? m.refundAmount
                  : m.reimbursementAmount}
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {crossCurrency && preview
                  ? m.crossCurrencyConverted(
                      formatUnsignedCurrencyAmount(
                        preview.convertedAmount,
                        amountCurrency,
                      ),
                      formattedRate
                        ? m.crossCurrencyRate(
                            formattedRate.date,
                            formattedRate.base,
                            formattedRate.value,
                            formattedRate.quote,
                          )
                        : "",
                    )
                  : crossCurrency && pickerRatePending
                    ? m.exchangeRateLoading
                    : adjustedSelectedCandidate
                      ? selectedIsSettled
                        ? m.settledHint(pickerMode)
                        : surplusAmount > 0
                          ? m.remainingWithSurplus(
                              pickerMode,
                              formatUnsignedCurrencyAmount(
                                adjustedSelectedCandidate.remainingRefundableAmount,
                                amountCurrency,
                              ),
                              formatUnsignedCurrencyAmount(
                                String(surplusAmount),
                                amountCurrency,
                              ),
                            )
                          : m.remaining(
                              pickerMode,
                              formatUnsignedCurrencyAmount(
                                adjustedSelectedCandidate.remainingRefundableAmount,
                                amountCurrency,
                              ),
                            )
                      : m.selectFirst(pickerMode)}
              </Typography>
              {crossCurrency && preview && surplusAmount > 0 ? (
                <Typography variant="caption" color="textSecondary">
                  {m.crossCurrencySurplus(
                    formatUnsignedCurrencyAmount(
                      preview.businessNetAmount,
                      selectedAccountCurrency ?? "",
                    ),
                  )}
                </Typography>
              ) : null}
            </Stack>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
              <Typography
                sx={{
                  color: selectedCandidate ? "primary.main" : "text.disabled",
                  fontSize: "1.75rem",
                  fontWeight: 800,
                }}
              >
                {selectedCandidate
                  ? formatUnsignedCurrencyAmount(
                      pickerAmount.trim() || "0",
                      selectedAccountCurrency ??
                        selectedCandidate.accountCurrency,
                    )
                  : m.unselectedAmount}
              </Typography>
              {selectedCandidate ? (
                <EditRoundedIcon sx={{ color: "primary.main", fontSize: 18 }} />
              ) : null}
            </Stack>
          </ButtonBase>
        ) : null}
        <Stack direction="row" spacing={1.5}>
          <Button
            fullWidth
            onClick={
              editingItemId === null || pendingLink ? closeDrawer : handleDelete
            }
            type="button"
            variant="outlined"
            sx={
              editingItemId === null || pendingLink
                ? drawerCancelButtonSx
                : deleteButtonSx
            }
          >
            {editingItemId === null || pendingLink
              ? transactionItemPickerMessages.cancel
              : transactionItemPickerMessages.remove}
          </Button>
          <PrimaryActionButton
            disabled={
              isLinkedMode && (!selectedCandidate || pickerRateUnavailable)
            }
            fullWidth
            onClick={handleConfirm}
            type="button"
            sx={pickerDrawerDoneButtonSx}
          >
            {editingItemId === null || pendingLink
              ? transactionItemPickerMessages.confirm
              : transactionItemPickerMessages.saveEdit}
          </PrimaryActionButton>
        </Stack>
      </Box>
      <TransactionItemAmountDrawer
        open={amountOpen && open && isLinkedMode && Boolean(selectedCandidate)}
        title={pickerMode === "refund" ? m.refundAmount : m.reimbursementAmount}
        currency={
          selectedAccountCurrency ?? selectedCandidate?.accountCurrency ?? "JPY"
        }
        value={pickerAmount}
        onClose={() => setAmountOpen(false)}
        onConfirm={(amount) => {
          onPickerAmountChange(amount);
          setAmountOpen(false);
        }}
      />
      {managing && (
        <EmbeddedPageOverlay
          href={routePaths.categories}
          title={pickerDrawerMessages.manageCategories}
          loadingLabel={pickerDrawerMessages.managementLoading}
          onClose={() => setManaging(false)}
        />
      )}
    </BottomSheetDrawer>
  );
}

// 显示在记一笔 WizardDialog 之上。
const itemPickerDrawerSx = {
  zIndex: (theme: Theme) => theme.zIndex.modal,
};

const itemPickerDrawerPaperSx = {
  bgcolor: "background.paper",
  borderRadius: "24px 24px 0 0",
  display: "flex",
  flexDirection: "column",
  maxHeight: "92vh",
  overflow: "hidden",
};

const emptySearchSx = {
  alignItems: "center",
  border: 1,
  borderColor: "divider",
  borderRadius: `${designTokens.radius.xl}px`,
  display: "flex",
  justifyContent: "center",
  minHeight: 184,
};

const drawerCancelButtonSx = {
  borderColor: "divider",
  color: "text.primary",
  minHeight: 48,
};

const deleteButtonSx = {
  borderColor: "error.light",
  color: "error.main",
  minHeight: 48,
};

const typeToggleGroupSx = {
  flexShrink: 0,
  border: 1,
  borderColor: "divider",
  borderRadius: `${designTokens.radius.md}px`,
  p: "3px",
  display: "flex",
  mt: 1.5,
  "& .MuiToggleButtonGroup-grouped": {
    border: 0,
    borderRadius: `${designTokens.radius.item}px`,
    m: 0,
  },
  "& .MuiToggleButton-root": {
    color: "text.secondary",
    flex: 1,
    fontWeight: 700,
    minWidth: 0,
    px: 0.5,
    textTransform: "none",
    "&.Mui-selected": {
      bgcolor: "primary.main",
      color: "primary.contrastText",
      "@media (hover: none)": {
        "&:hover": {
          bgcolor: "primary.main",
          color: "primary.contrastText",
        },
      },
      "@media (hover: hover)": {
        "&:hover": { bgcolor: "primary.dark" },
      },
    },
    "&.Mui-disabled": {
      bgcolor: "action.disabledBackground",
      color: "text.disabled",
      opacity: 0.5,
    },
  },
};
