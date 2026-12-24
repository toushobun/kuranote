import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

import { TransactionsPageHeader } from "templates/transactions/TransactionsPageHeader/TransactionsPageHeader";
import { TransactionsSkeleton } from "templates/transactions/TransactionsSkeleton";
import { TransactionsStickyHeader } from "templates/transactions/TransactionsStickyHeader";
import {
  transactionPageContentSx,
  transactionPageFrameSx,
} from "templates/transactions/transactionsPageLayout";

export default function TransactionsLoadingPage() {
  return (
    <LoadingFade>
      <Box
        role="status"
        aria-label="页面数据加载中"
        aria-busy="true"
        data-page-background="transactions"
        sx={transactionPageFrameSx}
      >
        <Stack spacing={2.2} sx={transactionPageContentSx}>
          <TransactionsStickyHeader>
            <TransactionsPageHeader />
          </TransactionsStickyHeader>

          <TransactionsSkeleton />
        </Stack>
      </Box>
    </LoadingFade>
  );
}
