"use client";

import Button from "@mui/material/Button";
import { useEffect } from "react";

import { translate } from "i18n/translate";
import { routePaths } from "config/paths";
import { ErrorState } from "molecules/ui/ErrorState";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

export default function MerchantsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => console.error(error), [error]);

  return (
    <SettingsPageLayout
      back={{
        href: routePaths.settings,
        label: translate("merchant.page.backToSettings"),
      }}
      title={translate("merchant.page.title")}
    >
      <ErrorState
        action={
          <Button onClick={reset} variant="outlined">
            {translate("appUi.merchantsError.retry")}
          </Button>
        }
        description={translate("appUi.merchantsError.description")}
        title={translate("appUi.merchantsError.title")}
      />
    </SettingsPageLayout>
  );
}
