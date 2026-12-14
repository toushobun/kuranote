import { TransactionStepFlowSkeleton } from "templates/transactions/TransactionStepFlowSkeleton";
import { renderLoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

export default function TransactionsNewLoadingPage() {
  return renderLoadingFade(<TransactionStepFlowSkeleton />);
}
