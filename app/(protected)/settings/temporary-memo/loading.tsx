import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";

import { routePaths } from "config/paths";
import { temporaryMemoMessages as m } from "config/temporaryMemo";
import { SectionCard } from "molecules/ui/SectionCard";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";

export default function SettingsTemporaryMemoLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        back={{ href: routePaths.settingsProfile, label: m.backToProfile }}
        subtitle={m.subtitle}
        title={m.title}
      >
        <Box role="status" aria-label={m.loading} aria-busy="true">
          <Stack spacing={1.25}>
            <SectionCard>
              <Stack spacing={1.5}>
                <Skeleton variant="rounded" height={160} />
                <Skeleton variant="rounded" height={40} />
              </Stack>
            </SectionCard>
            <SectionCard>
              <Stack spacing={1.5}>
                <Skeleton variant="text" width="70%" />
                <Skeleton variant="rounded" height={40} />
              </Stack>
            </SectionCard>
          </Stack>
        </Box>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
