import { EditTransactionSkeleton } from "templates/transactions/EditTransactionSkeleton";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

export default function TransactionEditLoadingPage() {
  return (
    <LoadingFade>
      <EditTransactionSkeleton />
    </LoadingFade>
  );
}
