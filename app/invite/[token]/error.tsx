"use client";

import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Link from "next/link";

import { routePaths } from "config/paths";
import { ErrorState } from "molecules/ui/ErrorState";
import { PageShell } from "templates/layout/PageShell";
import { translate } from "i18n/translate";

type LedgerInviteErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function LedgerInviteError({ reset }: LedgerInviteErrorProps) {
  return (
    <PageShell maxWidth="xs">
      <Stack
        sx={{
          justifyContent: "center",
          minHeight: "100dvh",
          py: 3,
        }}
      >
        <ErrorState
          action={
            <Stack direction="row" spacing={1.25} sx={{ width: "100%" }}>
              <Button
                component={Link}
                fullWidth
                href={routePaths.home}
                variant="outlined"
              >
                {translate("appUi.tokenError.backToHome")}
              </Button>
              <Button fullWidth onClick={reset} variant="contained">
                {translate("appUi.tokenError.reload")}
              </Button>
            </Stack>
          }
          description={translate("appUi.tokenError.description")}
          title={translate("appUi.tokenError.title")}
        />
      </Stack>
    </PageShell>
  );
}
