import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

import { TransactionsLoadingHeader } from "templates/transactions/TransactionsPageHeader/TransactionsLoadingHeader";
import { TransactionsSkeleton } from "templates/transactions/TransactionsSkeleton";
import { TransactionsStickyHeader } from "templates/transactions/TransactionsStickyHeader";
import {
  transactionPageContentSx,
  transactionPageFrameSx,
} from "templates/transactions/transactionsPageLayout";
import { translate } from "i18n/translate";

export default function TransactionsLoadingPage() {
  return (
    <LoadingFade>
      <Box
        role="status"
        aria-label={translate("appUi.indexLoading.loading")}
        aria-busy="true"
        data-page-background="transactions"
        sx={transactionPageFrameSx}
      >
        <Stack spacing={2.2} sx={transactionPageContentSx}>
          <TransactionsStickyHeader>
            <TransactionsLoadingHeader />
          </TransactionsStickyHeader>

          <TransactionsSkeleton />
        </Stack>
      </Box>
    </LoadingFade>
  );
}
