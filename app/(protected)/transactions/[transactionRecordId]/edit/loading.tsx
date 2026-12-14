import { EditTransactionSkeleton } from "templates/transactions/EditTransactionSkeleton";
import { renderLoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

export default function TransactionEditLoadingPage() {
  return renderLoadingFade(<EditTransactionSkeleton />);
}
