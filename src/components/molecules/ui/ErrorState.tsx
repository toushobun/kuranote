import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { SectionCard } from "molecules/ui/SectionCard";
import { translate } from "i18n/translate";

type ErrorStateProps = {
  action?: ReactNode;
  description?: ReactNode;
  title?: ReactNode;
};

export function ErrorState({
  action,
  description = translate("sharedUi.ErrorState.description"),
  title = translate("sharedUi.ErrorState.title"),
}: ErrorStateProps) {
  return (
    <SectionCard role="alert" sx={{ borderColor: "error.light" }}>
      <Stack spacing={2}>
        <Typography color="error" variant="h6" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        {description ? (
          <Typography color="textSecondary">{description}</Typography>
        ) : null}
        {action ? <Box>{action}</Box> : null}
      </Stack>
    </SectionCard>
  );
}

export function ErrorRetryButton({
  children = translate("sharedUi.ErrorState.retry"),
}: {
  children?: ReactNode;
}) {
  return <Button variant="outlined">{children}</Button>;
}
