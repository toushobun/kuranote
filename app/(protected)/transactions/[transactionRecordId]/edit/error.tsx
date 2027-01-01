"use client";

import Button from "@mui/material/Button";
import { useEffect } from "react";

import { ErrorState } from "molecules/ui/ErrorState";
import { PageHeader } from "templates/layout/PageHeader";
import { PageShell } from "templates/layout/PageShell";
import { translate } from "i18n/translate";

function getEditTransactionLoadErrorDescription(): string {
  return translate("appUi.editError.retryLater");
}

type TransactionEditErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function TransactionEditErrorPage({
  error,
  reset,
}: TransactionEditErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const description = error.digest
    ? translate("appUi.editError.descriptionWithDigest", {
        description: getEditTransactionLoadErrorDescription(),
        digest: error.digest,
      })
    : getEditTransactionLoadErrorDescription();

  return (
    <PageShell>
      <PageHeader
        title={translate("appUi.editError.pageTitle")}
        subtitle={translate("appUi.editError.subtitle")}
      />
      <ErrorState
        title={translate("appUi.editError.title")}
        description={description}
        action={
          <Button variant="outlined" onClick={reset}>
            {translate("appUi.editError.retry")}
          </Button>
        }
      />
    </PageShell>
  );
}
