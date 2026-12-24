import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { DataItemCard } from "atoms/ui/DataItemCard";
import { LoadingFade } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { activityLogMessages as m } from "config/activityLogMessages";
import { routePaths } from "config/paths";
import { SettingsPageLayout } from "templates/layout/SettingsPageLayout";
import { ActivityTargetTypeFilterRow } from "templates/settings/ActivityLog/ActivityLog";

export default function SettingsActivityLoading() {
  return (
    <LoadingFade>
      <SettingsPageLayout
        stickyHeader
        back={{ href: routePaths.settings, label: m.backToSettings }}
        title={m.title}
        toolbar={
          <LoadingInert>
            <ActivityTargetTypeFilterRow value={null} />
          </LoadingInert>
        }
      >
        <DataItemCard>
          <Stack
            aria-busy="true"
            aria-label={m.loading}
            divider={<Divider />}
            role="status"
            spacing={1.5}
          >
            {[0, 1, 2, 3].map((index) => (
              <Stack direction="row" key={index} spacing={1.5}>
                <Skeleton height={36} variant="circular" width={36} />
                <Stack sx={{ flex: 1 }}>
                  <Skeleton variant="text" width="55%" />
                  <Skeleton variant="text" width="40%" />
                </Stack>
              </Stack>
            ))}
          </Stack>
        </DataItemCard>
      </SettingsPageLayout>
    </LoadingFade>
  );
}
