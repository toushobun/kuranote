import { TransactionSearchTemplate } from "templates/transactions/TransactionSearch";
import { renderLoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

const emptyTransactionSearchPage = {
  items: [],
  nextOffset: null,
  totalCount: 0,
};

export default function TransactionsSearchLoadingPage() {
  return renderLoadingFade(
    <TransactionSearchTemplate
      errorMessage={null}
      initialPage={emptyTransactionSearchPage}
      initialQuery=""
      isLoading
    />,
  );
}
