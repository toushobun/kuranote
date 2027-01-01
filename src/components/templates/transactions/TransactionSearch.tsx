"use client";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { routePaths } from "config/paths";
import { translate } from "i18n/translate";
import { ListBatchDeleteControls } from "organisms/listSelection/ListBatchDeleteControls";
import { ListBatchDeleteScope } from "organisms/listSelection/ListBatchDeleteScope";
import { MerchantSpendingTotalCard } from "organisms/merchants/MerchantSpendingTotalCard/MerchantSpendingTotalCard";
import { TransactionMonthList } from "organisms/transactions/TransactionMonthList/TransactionMonthList";
import { usePendingTransactionOverlay } from "organisms/transactions/TransactionSaveQueue/usePendingTransactionOverlay";
import { SearchIllustration } from "molecules/ui/SearchIllustration";
import { SearchNoResults } from "molecules/ui/SearchNoResults";
import { userThemeCardBorderSx } from "theme/userThemeCardSx";
import { designTokens } from "theme/theme";
import { releaseKeyboardProxy } from "utils/keyboardProxy";
import type {
  TransactionBatchVoidAction,
  TransactionGroupPage,
  TransactionMonthPage,
  TransactionSearchMerchantHit,
  TransactionSearchView,
} from "types/transactions";

import { TransactionsSkeleton } from "./TransactionsSkeleton";
import {
  transactionPageContentSx,
  transactionPageFrameSx,
} from "./transactionsPageLayout";
import { TransactionsStickyHeader } from "./TransactionsStickyHeader";
import { useTransactionBatchDelete } from "./useTransactionBatchDelete";
import { useTransactionSearch } from "./useTransactionSearch";

export type TransactionSearchTemplateProps = {
  /** 结果行左滑删除（#1387）。 */
  deleteTransactionsAction?: TransactionBatchVoidAction;
  errorMessage: string | null;
  initialQuery: string;
  isLoading?: boolean;
  loadGroupItemsAction?: (
    query: string,
    monthKey: string,
    offset: number,
  ) => Promise<TransactionMonthPage>;
  loadGroupPageAction?: (
    query: string,
    offset: number,
  ) => Promise<TransactionGroupPage>;
  /** 搜索词命中商家名称 / 别名时，结果上方的商家合计（#1502）。 */
  merchantHits?: TransactionSearchMerchantHit[];
  searchView: TransactionSearchView;
};

/** 明细搜索页：结果与明细列表一样按月份分组（#1275）。 */
export function TransactionSearchTemplate({
  deleteTransactionsAction,
  errorMessage,
  initialQuery,
  isLoading = false,
  loadGroupItemsAction,
  loadGroupPageAction,
  merchantHits = [],
  searchView,
}: TransactionSearchTemplateProps) {
  const search = useTransactionSearch({ initialQuery });
  const hasResults = searchView.groupView.groups.length > 0;
  const router = useRouter();
  // 删掉后重新读取搜索结果。
  const batchDelete = useTransactionBatchDelete({
    deleteAction: deleteTransactionsAction,
    onDeleted: () => router.refresh(),
  });
  // 改过还没上传完的记录先显示改后的内容和上传状态（不知道新增的记录是否命中，不加新增）。
  const pendingOverlay = usePendingTransactionOverlay({
    includeAddedRows: false,
  });

  return (
    <Box data-page-background="transactions" sx={transactionPageFrameSx}>
      <Stack spacing={2.2} sx={transactionPageContentSx}>
        <TransactionsStickyHeader>
          <Stack direction="row" sx={searchHeaderSx}>
            <IconButton
              aria-label={translate("transaction.page.backToTransactions")}
              component={Link}
              href={routePaths.transactions}
              sx={headerActionSx}
            >
              <ArrowBackRoundedIcon />
            </IconButton>

            <Box
              component="form"
              onSubmit={search.submitSearch}
              sx={searchFormSx}
            >
              {search.isSearching ? (
                <CircularProgress
                  aria-label={searchText.searchingLabel}
                  size={searchIconSize}
                  sx={searchProgressSx}
                />
              ) : (
                <SearchRoundedIcon sx={searchIconSx} />
              )}
              <InputBase
                autoFocus
                fullWidth
                inputProps={{
                  "aria-label": searchText.inputLabel,
                  // 绑在 input 本身，选字确定时读取输入框的文字。
                  onCompositionEnd: search.endComposition,
                  onCompositionStart: search.startComposition,
                }}
                onChange={search.changeInput}
                // 从明细点搜索时已先弹出键盘，输入框接手后删掉临时输入框（#1373）。
                onFocus={releaseKeyboardProxy}
                placeholder={searchText.placeholder}
                sx={searchInputSx}
                value={search.inputValue}
              />
              {search.inputValue ? (
                <IconButton
                  aria-label={searchText.clearLabel}
                  onClick={search.clearSearch}
                  size="small"
                  sx={clearButtonSx}
                >
                  <CancelRoundedIcon fontSize="small" />
                </IconButton>
              ) : null}
            </Box>

            <Button
              component={Link}
              href={routePaths.transactions}
              sx={cancelButtonSx}
            >
              {searchText.cancel}
            </Button>
          </Stack>
        </TransactionsStickyHeader>

        {isLoading ? (
          <SearchLoadingState />
        ) : errorMessage ? (
          <SearchErrorState errorMessage={errorMessage} />
        ) : !initialQuery ? (
          <SearchGuideState title={searchText.guideTitle} />
        ) : !hasResults ? (
          <SearchNoResults />
        ) : (
          <Stack spacing={1.3}>
            <Typography sx={resultCountSx}>
              {searchText.resultCount(searchView.totalCount)}
            </Typography>
            {merchantHits.map((hit) => (
              <MerchantSpendingTotalCard
                key={hit.id}
                merchant={hit}
                total={hit.total}
              />
            ))}
            <ListBatchDeleteScope batchDelete={batchDelete} selectable={false}>
              <TransactionMonthList
                {...(loadGroupItemsAction
                  ? {
                      loadGroupItemsAction: (
                        monthKey: string,
                        offset: number,
                      ) => loadGroupItemsAction(initialQuery, monthKey, offset),
                    }
                  : {})}
                {...(loadGroupPageAction
                  ? {
                      loadMoreGroupsAction: (offset: number) =>
                        loadGroupPageAction(initialQuery, offset),
                    }
                  : {})}
                pendingOverlay={pendingOverlay}
                timeGroupView={searchView.groupView}
              />
            </ListBatchDeleteScope>
          </Stack>
        )}
      </Stack>
      <ListBatchDeleteControls
        batchDelete={batchDelete}
        unit={translate("transaction.batchDelete.unit")}
      />
    </Box>
  );
}

function SearchGuideState({ title }: { title: string }) {
  return (
    <Stack spacing={1.2} sx={emptyStateSx}>
      <SearchIllustration variant="guide" />
      <Typography sx={emptyTitleSx}>{title}</Typography>
    </Stack>
  );
}

function SearchLoadingState() {
  return (
    <Stack
      aria-busy="true"
      aria-label={translate("transactionUi.TransactionSearch.loading")}
      role="status"
      spacing={1.3}
      sx={loadingStateSx}
    >
      <Typography sx={emptyDescriptionSx}>
        {translate("transactionUi.TransactionSearch.searching")}
      </Typography>
      <TransactionsSkeleton />
    </Stack>
  );
}

function SearchErrorState({ errorMessage }: { errorMessage: string }) {
  return (
    <Stack spacing={1.2} sx={emptyStateSx}>
      <Typography sx={emptyTitleSx}>
        {translate("transactionUi.TransactionSearch.loadFailed")}
      </Typography>
      <Typography sx={emptyDescriptionSx}>{errorMessage}</Typography>
      <Button onClick={() => globalThis.location.reload()} sx={pillButtonSx}>
        {translate("transactionUi.TransactionSearch.retry")}
      </Button>
    </Stack>
  );
}

const searchText = {
  get cancel() {
    return translate("transactionUi.TransactionSearch.cancel");
  },
  get clearLabel() {
    return translate("transactionUi.TransactionSearch.clearLabel");
  },
  get guideTitle() {
    return translate("transactionUi.TransactionSearch.guideTitle");
  },
  get inputLabel() {
    return translate("transactionUi.TransactionSearch.inputLabel");
  },
  get placeholder() {
    return translate("transactionUi.TransactionSearch.placeholder");
  },
  resultCount: (count: number) =>
    translate("transactionUi.TransactionSearch.resultCount", {
      count: String(count),
    }),
  get searchingLabel() {
    return translate("transactionUi.TransactionSearch.searchingLabel");
  },
} as const;

const searchHeaderSx = {
  alignItems: "center",
  gap: 0.8,
};

const headerActionSx = {
  "@media (hover: hover)": {
    "&:hover": {
      bgcolor: "var(--user-theme-badge-bg)",
    },
  },
  color: "text.primary",
  flexShrink: 0,
  height: 38,
  p: 0,
  width: 38,
};

const searchFormSx = {
  alignItems: "center",
  bgcolor: "background.paper",
  ...userThemeCardBorderSx,
  borderRadius: `${designTokens.radius.full}px`,
  display: "flex",
  flex: 1,
  gap: 0.8,
  minWidth: 0,
  px: 1.2,
  py: 0.45,
};

const searchIconSize = 19;

const searchIconSx = {
  color: "text.secondary",
  flexShrink: 0,
  fontSize: searchIconSize,
};

const searchProgressSx = {
  color: "text.secondary",
  flexShrink: 0,
};

const searchInputSx = {
  flex: 1,
  fontSize: 16,
  fontWeight: 700,
  minWidth: 0,
  "& .MuiInputBase-input": {
    py: 0.1,
  },
};

const clearButtonSx = {
  color: "text.secondary",
  flexShrink: 0,
  height: 28,
  p: 0,
  width: 28,
};

const cancelButtonSx = {
  color: "var(--user-theme-action-text)",
  flexShrink: 0,
  fontWeight: 900,
  minWidth: "auto",
  px: 0.5,
};

const resultCountSx = {
  color: "text.secondary",
  fontSize: 13,
  fontWeight: 800,
};

const emptyStateSx = {
  alignItems: "center",
  minHeight: "calc(100dvh - 260px)",
  pt: { xs: 9, sm: 11 },
  textAlign: "center",
};

const emptyTitleSx = {
  color: "var(--user-theme-tx-name)",
  fontSize: 18,
  fontWeight: 900,
};

const emptyDescriptionSx = {
  color: "text.secondary",
  fontSize: 13,
  fontWeight: 700,
};

const loadingStateSx = {
  minHeight: "calc(100dvh - 220px)",
};

const pillButtonSx = {
  "@media (hover: hover)": {
    "&:hover": {
      bgcolor: "var(--user-theme-field-card-selected-bg)",
    },
  },
  bgcolor: "var(--user-theme-action-bg)",
  borderRadius: `${designTokens.radius.full}px`,
  color: "var(--user-theme-action-text)",
  fontWeight: 900,
  px: 2.4,
};
