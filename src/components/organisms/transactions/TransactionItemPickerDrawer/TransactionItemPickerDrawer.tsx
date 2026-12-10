import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { useEffect, useMemo, useRef, useState } from "react";

import EditRoundedIcon from "@mui/icons-material/EditRounded";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import CloseIcon from "@mui/icons-material/Close";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import { TransactionItemAmountDrawer } from "../TransactionItemAmountDrawer/TransactionItemAmountDrawer";
import { formatUnsignedCurrencyAmount } from "utils/transactions";
import { transactionLinkCandidateMessages as m } from "config/transactionStepFlowMessages";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import type { Theme } from "@mui/material/styles";
import { categoryCreateMessages } from "config/categoryMessages";
import type { CategoryParentOption } from "types/categories";
import { getCategoryDisplayName } from "utils/categoryNames";
import { defaultCategoryEmoji } from "config/categoryEmojis";
import { SectionGridPicker } from "molecules/transactions/SectionGridPicker/SectionGridPicker";
import { PickerGridCell } from "molecules/transactions/SectionGridPicker/PickerGridCell";
import Typography from "@mui/material/Typography";

import { PrimaryActionButton } from "atoms/ui/PrimaryActionButton/PrimaryActionButton";
import { primaryActionButtonNoHoverBrightenSx } from "atoms/ui/PrimaryActionButton/primaryActionButtonSx";
import { transactionItemPickerMessages } from "config/transactionStepFlowMessages";
import type { TransactionSpecialStatus } from "internal/transaction";
import { bottomNavigationLayout } from "organisms/navigation/bottomNavigationLayout";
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
  const [searchText, setSearchText] = useState("");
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
    Number(adjustedSelectedCandidate.remainingRefundableAmount) <= 0;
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
  const displayedGroups = useMemo(() => {
    const existingGroups = categoryGroups.filter(
      (group) => group.categories[0]?.type === pickerMode,
    );
    const parents =
      categoryParentOptions?.filter((parent) => parent.type === pickerMode) ??
      [];
    const typeGroups = [
      ...parents.map(
        (parent) =>
          existingGroups.find((group) => group.id === parent.id) ?? {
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
  }, [categoryGroups, categoryParentOptions, searchText, pickerMode]);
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
    <Drawer
      anchor="bottom"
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
      <Box sx={drawerHandleSx}>
        <Box sx={drawerHandleBarSx} />
      </Box>

      <Stack direction="row" sx={drawerHeaderSx}>
        <Typography component="h2" variant="h6" sx={drawerTitleSx}>
          {editingItemId === null || pendingLink
            ? transactionItemPickerMessages.addTitle
            : transactionItemPickerMessages.editTitle}
        </Typography>
        <IconButton
          aria-label={transactionItemPickerMessages.close}
          onClick={closeDrawer}
          sx={closeButtonSx}
        >
          <CloseIcon />
        </IconButton>
      </Stack>

      <Box
        sx={
          isLinkedMode
            ? drawerBodySx
            : {
                ...drawerBodySx,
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
            <TextField
              fullWidth
              onChange={(event) => setSearchText(event.target.value)}
              placeholder={transactionItemPickerMessages.searchCategory}
              size="small"
              slotProps={{
                htmlInput: {
                  "aria-label": transactionItemPickerMessages.searchCategory,
                },
                input: {
                  endAdornment: searchText ? (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={transactionItemPickerMessages.clearSearch}
                        edge="end"
                        onClick={() => setSearchText("")}
                        size="small"
                      >
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon color="action" fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
              sx={searchFieldSx}
              value={searchText}
            />

            {filteredCategoryOptions.length === 0 &&
            displayedGroups.length === 0 ? (
              <Typography color="textSecondary">
                {transactionItemPickerMessages.missingCategories}
              </Typography>
            ) : (
              <>
                {displayedGroups.length === 0 ? (
                  <Box sx={emptySearchSx}>
                    <Typography color="textSecondary" variant="body2">
                      {transactionItemPickerMessages.noMatchingCategory}
                    </Typography>
                  </Box>
                ) : (
                  <SectionGridPicker
                    key={`${pickerSessionKey}:${pickerMode}:${searchText}`}
                    initialSectionKey={selectedCategoryGroup?.id}
                    sections={displayedGroups.map((group) => {
                      const parent = categoryParentOptions?.find(
                        (option) => option.id === group.id,
                      );
                      return {
                        key: group.id,
                        label: getCategoryDisplayName(group.name, undefined),
                        title: group.name,
                        content: (
                          <>
                            {group.categories.map((category) => (
                              <PickerGridCell
                                key={category.id}
                                label={getCategoryDisplayName(
                                  category.name,
                                  category.iconName,
                                )}
                                icon={category.iconName || defaultCategoryEmoji}
                                selected={pickerCategoryId === category.id}
                                disabled={isCategoryDisabled(category)}
                                onClick={() =>
                                  selectCategory(group.id, category.id)
                                }
                              />
                            ))}
                            {parent && onAddCategory && (
                              <PickerGridCell
                                add
                                label={categoryCreateMessages.title}
                                disabled={parent.type === disabledCategoryType}
                                onClick={() =>
                                  onAddCategory(parent, (category) => {
                                    setSearchText("");
                                    onGroupSelect(parent.id, category.id);
                                  })
                                }
                              />
                            )}
                          </>
                        ),
                      };
                    })}
                  />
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
              </>
            )}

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

      <Box sx={drawerFooterSx}>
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
            sx={drawerDoneButtonSx}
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
    </Drawer>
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

const drawerHandleSx = {
  display: "flex",
  flexShrink: 0,
  justifyContent: "center",
  pt: 1.25,
};

const drawerHandleBarSx = {
  bgcolor: "divider",
  borderRadius: `${designTokens.radius.full}px`,
  height: 4,
  width: 48,
};

const drawerHeaderSx = {
  alignItems: "center",
  flexShrink: 0,
  justifyContent: "space-between",
  px: 2.5,
  py: 0.75,
};

const drawerTitleSx = { fontWeight: 800 };
const closeButtonSx = { color: "text.secondary", mr: -1 };

const drawerBodySx = {
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  overscrollBehaviorY: "none",
  px: 2.5,
  pb: 1.5,
};

const searchFieldSx = {
  flexShrink: 0,
  mb: 1,
  mt: 1.5,
  "& .MuiOutlinedInput-root": { borderRadius: `${designTokens.radius.md}px` },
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

const drawerFooterSx = {
  bgcolor: "background.paper",
  borderTop: "1px dashed",
  borderColor: "divider",
  flexShrink: 0,
  px: 2.5,
  pt: 1.25,
  pb: (theme: Theme) =>
    `calc(${theme.spacing(2)} + ${bottomNavigationLayout.safeAreaPaddingBottom})`,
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

const drawerDoneButtonSx = {
  borderRadius: `${designTokens.radius.md}px`,
  fontWeight: 700,
  minHeight: 48,
  ...primaryActionButtonNoHoverBrightenSx,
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
