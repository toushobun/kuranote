import { TransactionSearchTemplate } from "templates/transactions/TransactionSearch";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

const emptyTransactionSearchPage = {
  items: [],
  nextOffset: null,
  totalCount: 0,
};

export default function TransactionsSearchLoadingPage() {
  return (
    <LoadingFade>
      <TransactionSearchTemplate
        errorMessage={null}
        initialPage={emptyTransactionSearchPage}
        initialQuery=""
        isLoading
      />
    </LoadingFade>
  );
}
