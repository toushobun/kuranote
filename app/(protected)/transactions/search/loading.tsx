import { emptyTransactionSearchView } from "internal/transaction";
import { TransactionSearchTemplate } from "templates/transactions/TransactionSearch";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

export default function TransactionsSearchLoadingPage() {
  return (
    <LoadingFade>
      <TransactionSearchTemplate
        errorMessage={null}
        initialQuery=""
        isLoading
        searchView={emptyTransactionSearchView}
      />
    </LoadingFade>
  );
}
