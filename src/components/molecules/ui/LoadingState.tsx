import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { SectionCard } from "molecules/ui/SectionCard";
import { translate } from "i18n/translate";

type LoadingStateProps = {
  description?: ReactNode;
  title?: ReactNode;
};

export function LoadingState({
  description = translate("sharedUi.LoadingState.description"),
  title = translate("sharedUi.LoadingState.title"),
}: LoadingStateProps) {
  return (
    <SectionCard role="status">
      <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center" }}>
        <CircularProgress aria-hidden="true" size={28} />
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        {description ? (
          <Typography color="textSecondary">{description}</Typography>
        ) : null}
      </Stack>
    </SectionCard>
  );
}
